import React, {forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState} from 'react';
import {View} from 'react-native';
import WebView from 'react-native-webview';
import type {PlayerEvent, PlayerHandle, PlayerItem, PlayerStart} from '~/components/training/player';

/** The page never says "ready": give up after this long … */
const READY_TIMEOUT_MS = 20000;
/** … or this long after it finished loading */
const READY_AFTER_LOAD_MS = 8000;

const originOf = (url: string) => (/^https?:\/\/[^/?#]+/i.exec(url)?.[0] || '').toLowerCase();

/** JSON that is also safe inside a script */
const toScript = (value: unknown) =>
  JSON.stringify(value ?? null).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

type Props = {
  /** `playerUrl` of the playback answer */
  url: string;
  item: PlayerItem;
  getStart: () => PlayerStart;
  fullscreen?: boolean;
  onEvent: (e: PlayerEvent) => void;
  /** Ready to play: hide the loading picture */
  onReady?: () => void;
  /** The page can't be used: show the fallback player */
  onUnavailable: () => void;
  /** "refresh" (new audio link) and "bookmark": the page waits for the answer */
  onQuestion?: (type: 'refresh' | 'bookmark', data: any) => Promise<any>;
};

/**
 * The player of the web, so the app has the same controls and look. It is a
 * page of the admin panel (`/app-player`) in a WebView. The app tells it what
 * to play; it answers with what was watched.
 */
export const WebPlayer = forwardRef<PlayerHandle, Props>(
  ({url, item, getStart, fullscreen = false, onEvent, onReady, onUnavailable, onQuestion}, ref) => {
    const webRef = useRef<WebView>(null);
    const readyRef = useRef(false);
    const afterLoadRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    /** A new number builds the WebView again (Android, when its process was stopped) */
    const [round, setRound] = useState(0);

    // the newest props, for messages that come later
    const latest = useRef({item, getStart, fullscreen, onEvent, onReady, onUnavailable, onQuestion});
    latest.current = {item, getStart, fullscreen, onEvent, onReady, onUnavailable, onQuestion};

    const call = useCallback((name: string, ...args: unknown[]) => {
      webRef.current?.injectJavaScript(
        `try{window.AppPlayer&&window.AppPlayer.${name}(${args.map(toScript).join(',')})}catch(e){};true;`,
      );
    }, []);

    const load = useCallback(() => {
      call('load', {...latest.current.item, ...latest.current.getStart()});
      if (latest.current.fullscreen) call('setFullscreen', true);
    }, [call]);

    const unavailable = useCallback(() => {
      if (!readyRef.current) latest.current.onUnavailable();
    }, []);

    useImperativeHandle(ref, () => ({flush: () => call('flush'), pause: () => call('pause')}), [call]);

    useEffect(() => {
      const timer = setTimeout(unavailable, READY_TIMEOUT_MS);
      return () => {
        clearTimeout(timer);
        clearTimeout(afterLoadRef.current);
      };
    }, [round, unavailable]);

    // other media (a new link after the old one ran out)
    const firstItem = useRef(item);
    useEffect(() => {
      if (firstItem.current === item) return;
      firstItem.current = item;
      if (readyRef.current) load();
    }, [item, load]);

    useEffect(() => {
      if (readyRef.current) call('setFullscreen', fullscreen);
    }, [fullscreen, call]);

    const onMessage = async (raw: string) => {
      let msg: any;
      try {
        msg = JSON.parse(raw);
      } catch (e) {
        return;
      }
      if (msg?.type === 'ready') {
        // comes again when the phone had to load the page again: it continues from the last position
        readyRef.current = true;
        clearTimeout(afterLoadRef.current);
        load();
        latest.current.onReady?.();
        return;
      }
      if (!msg?.type || msg.tag !== latest.current.item.tag) return;
      if (msg.type === 'refresh' || msg.type === 'bookmark') {
        try {
          call('answer', msg.id, true, await latest.current.onQuestion?.(msg.type, msg));
        } catch (e) {
          call('answer', msg.id, false);
        }
        return;
      }
      latest.current.onEvent(msg as PlayerEvent);
    };

    const origin = originOf(url);

    return (
      <View style={{flex: 1, backgroundColor: item.kind === 'audio' ? '#fff' : '#000'}}>
        <WebView
          key={round}
          ref={webRef}
          source={{uri: url}}
          originWhitelist={['*']}
          style={{flex: 1, backgroundColor: item.kind === 'audio' ? '#fff' : '#000', opacity: 0.99}}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          // full screen is done by the session page (it turns the phone), not by the WebView
          allowsFullscreenVideo={false}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          textZoom={100}
          setSupportMultipleWindows={false}
          javaScriptCanOpenWindowsAutomatically={false}
          allowsBackForwardNavigationGestures={false}
          webviewDebuggingEnabled={__DEV__}
          onMessage={e => onMessage(e.nativeEvent.data)}
          onLoadEnd={() => {
            clearTimeout(afterLoadRef.current);
            if (!readyRef.current) afterLoadRef.current = setTimeout(unavailable, READY_AFTER_LOAD_MS);
          }}
          onError={unavailable}
          onHttpError={e => e.nativeEvent.statusCode >= 400 && unavailable()}
          // iPhone: the page's process was stopped (low memory). It loads again and says "ready".
          onContentProcessDidTerminate={() => webRef.current?.reload()}
          onRenderProcessGone={() => {
            readyRef.current = false;
            setRound(n => n + 1);
          }}
          onShouldStartLoadWithRequest={req => {
            // YouTube's frame inside the page
            if (req.isTopFrame === false) return true;
            if (req.url === 'about:blank') return true;
            // the page itself; never another website in its place ("Watch on YouTube")
            return originOf(req.url) === origin;
          }}
        />
      </View>
    );
  },
);
WebPlayer.displayName = 'WebPlayer';

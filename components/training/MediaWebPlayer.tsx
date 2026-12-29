import React, {forwardRef, useImperativeHandle, useMemo, useRef} from 'react';
import WebView from 'react-native-webview';

export type MediaTick = {
  type: 'tick' | 'ended' | 'error' | 'start';
  t?: number;
  d?: number;
  /** current speed */
  r?: number;
  playing?: boolean;
};

export type MediaHandle = {pause: () => void};

/**
 * Video / audio file with the phone's own controls, in a WebView. Only the
 * fallback: normally the web's player is used (`WebPlayer`).
 *
 * Sends the position every second, and at once on pause, seek and speed change,
 * so skips are counted correctly. `start` = where to continue.
 */
export const MediaWebPlayer = forwardRef<
  MediaHandle,
  {
    kind: 'video' | 'audio';
    url: string;
    start?: number;
    poster?: string;
    height: number;
    onEvent: (e: MediaTick) => void;
  }
>(({kind, url, start = 0, poster, height, onEvent}, ref) => {
  const webRef = useRef<WebView>(null);
  useImperativeHandle(
    ref,
    () => ({pause: () => webRef.current?.injectJavaScript("document.getElementById('m').pause();true;")}),
    [],
  );
  const html = useMemo(
    () => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:${kind === 'video' ? '#000' : 'transparent'};display:flex;align-items:center}
video{width:100%;height:100%;background:#000}audio{width:100%}</style></head><body>
<${kind} id="m" controls playsinline webkit-playsinline preload="metadata" controlsList="nodownload"></${kind}>
<script>(function(){
var m=document.getElementById('m');var start=${Math.max(0, Math.floor(start || 0))};
m.src=${JSON.stringify(url)};${poster && kind === 'video' ? `m.poster=${JSON.stringify(poster)};` : ''}
function send(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
function tick(type){send({type:type||'tick',t:m.currentTime||0,d:m.duration||0,r:m.playbackRate||1,playing:!m.paused&&!m.seeking});}
m.addEventListener('contextmenu',function(e){e.preventDefault();});
m.addEventListener('loadedmetadata',function(){if(start>5&&start<(m.duration||0)-10){m.currentTime=start;}else{start=0;}
send({type:'start',t:start,d:m.duration||0});});
m.addEventListener('ended',function(){tick('ended');});
m.addEventListener('error',function(){send({type:'error'});});
['pause','play','seeking','seeked','ratechange'].forEach(function(n){m.addEventListener(n,function(){tick();});});
setInterval(function(){if(!m.paused)tick();},1000);
})();</script></body></html>`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, url],
  );
  return (
    <WebView
      ref={webRef}
      originWhitelist={['*']}
      source={{html}}
      style={{height, backgroundColor: kind === 'video' ? '#000' : 'transparent'}}
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction={false}
      scrollEnabled={false}
      onMessage={e => {
        try {
          onEvent(JSON.parse(e.nativeEvent.data));
        } catch (err) {
          // not ours
        }
      }}
    />
  );
});
MediaWebPlayer.displayName = 'MediaWebPlayer';

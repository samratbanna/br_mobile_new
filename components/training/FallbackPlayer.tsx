import React, {forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState} from 'react';
import {View} from 'react-native';
import {Image} from 'expo-image';
import YoutubePlayer, {YoutubeIframeRef} from 'react-native-youtube-iframe';
import {MediaHandle, MediaTick, MediaWebPlayer} from '~/components/training/MediaWebPlayer';
import {PlayerEvent, PlayerHandle, PlayerItem, PlayerStart, resumePoint} from '~/components/training/player';
import {AUDIO_TICK_GAP_SEC, WatchTracker} from '~/lib/watchTracker';

const POLL_MS = 1000;
const SEND_EVERY_MS = 5000;

/**
 * Used when the web's player page can't open (older server, page blocked).
 * Plain YouTube / file player, but watching is measured with the same rules
 * and reported with the same messages.
 */
export const FallbackPlayer = forwardRef<
  PlayerHandle,
  {
    item: PlayerItem;
    getStart: () => PlayerStart;
    width: number;
    height: number;
    onEvent: (e: PlayerEvent) => void;
  }
>(({item, getStart, width, height, onEvent}, ref) => {
  const trackerRef = useRef<WatchTracker | null>(null);
  if (!trackerRef.current) trackerRef.current = new WatchTracker();
  const tracker = trackerRef.current;
  const [start] = useState(getStart);
  const ytRef = useRef<YoutubeIframeRef>(null);
  const mediaRef = useRef<MediaHandle>(null);
  const [playing, setPlaying] = useState(false);
  const pctRef = useRef(-1);
  const startedRef = useRef(false);
  const eventRef = useRef(onEvent);
  eventRef.current = onEvent;

  const startAt = resumePoint(start.startAt, start.watched.durationSec);

  const sendCoverage = useCallback(() => {
    const pct = tracker.coverage();
    if (!item.track || pct === pctRef.current) return;
    pctRef.current = pct;
    eventRef.current({type: 'coverage', pct});
  }, [item.track, tracker]);

  const flush = useCallback(() => {
    const watch = tracker.take();
    if (item.track && watch) eventRef.current({type: 'watch', watch});
  }, [item.track, tracker]);

  /** The player stands at its start position */
  const begin = useCallback(
    (at: number) => {
      if (startedRef.current) return;
      startedRef.current = true;
      tracker.rebase(at);
      if (at > 5 && item.track) eventRef.current({type: 'resumed', at: Math.round(at)});
    },
    [item.track, tracker],
  );

  useEffect(() => {
    tracker.seed(start.watched.buckets, start.watched.durationSec);
    sendCoverage();
    const timer = setInterval(flush, SEND_EVERY_MS);
    return () => {
      clearInterval(timer);
      flush();
    };
  }, [flush, sendCoverage, start, tracker]);

  useImperativeHandle(
    ref,
    () => ({
      flush,
      pause: () => {
        setPlaying(false);
        mediaRef.current?.pause();
      },
    }),
    [flush],
  );

  // YouTube does not tell its position, so ask it
  useEffect(() => {
    if (!item.youtubeId || !playing) return undefined;
    let stopped = false;
    const ask = async (paused: boolean) => {
      try {
        const [t, d, rate] = await Promise.all([
          ytRef.current?.getCurrentTime(),
          ytRef.current?.getDuration(),
          ytRef.current?.getPlaybackRate(),
        ]);
        if (t === undefined || (stopped && !paused)) return;
        begin(startAt);
        tracker.tick(Number(t), Number(d || 0), {rate: Number(rate || 1), paused});
        sendCoverage();
      } catch (e) {
        // not ready yet
      }
    };
    ask(false);
    const timer = setInterval(() => ask(false), POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
      // the position where it stopped: a jump before the next play is then a skip
      ask(true);
    };
  }, [begin, item.youtubeId, playing, sendCoverage, startAt, tracker]);

  if (item.youtubeId)
    return (
      <View style={{width, height, backgroundColor: '#000'}}>
        <YoutubePlayer
          ref={ytRef}
          height={height}
          width={width}
          videoId={item.youtubeId}
          play={playing}
          initialPlayerParams={{start: startAt ? Math.floor(startAt) : undefined, rel: false}}
          onChangeState={(state: string) => {
            if (state === 'playing') {
              setPlaying(true);
              onEvent({type: 'status', status: 'playing'});
            } else if (state === 'paused' || state === 'ended') {
              setPlaying(false);
              flush();
              onEvent({type: 'status', status: state});
            }
          }}
        />
      </View>
    );

  const onMedia = (e: MediaTick) => {
    if (e.type === 'error') {
      flush();
      onEvent({type: 'error', reason: 'MEDIA'});
      return;
    }
    if (e.type === 'start') {
      begin(Number(e.t || 0));
      if (e.d) tracker.duration = Number(e.d);
      sendCoverage();
      return;
    }
    tracker.tick(Number(e.t || 0), Number(e.d || 0), {
      rate: e.r,
      paused: !e.playing,
      maxGap: item.kind === 'audio' ? AUDIO_TICK_GAP_SEC : undefined,
    });
    sendCoverage();
    if (e.type === 'ended') {
      flush();
      onEvent({type: 'status', status: 'ended'});
    } else if (e.playing !== playing) {
      setPlaying(!!e.playing);
      if (!e.playing) flush();
      onEvent({type: 'status', status: e.playing ? 'playing' : 'paused'});
    }
  };

  if (item.kind === 'audio')
    return (
      <View style={{alignItems: 'center', paddingVertical: 20, borderRadius: 16, backgroundColor: '#0b2169'}}>
        {item.audio?.cover || item.poster ? (
          <Image
            source={{uri: item.audio?.cover || item.poster}}
            style={{width: 200, height: 200, borderRadius: 16}}
            contentFit="cover"
          />
        ) : null}
        <View style={{width: width - 32, marginTop: 16}}>
          <MediaWebPlayer
            ref={mediaRef}
            kind="audio"
            url={item.audio?.url || ''}
            start={start.startAt}
            height={64}
            onEvent={onMedia}
          />
        </View>
      </View>
    );

  return (
    <MediaWebPlayer
      ref={mediaRef}
      kind="video"
      url={item.src || ''}
      start={start.startAt}
      poster={item.poster}
      height={height}
      onEvent={onMedia}
    />
  );
});
FallbackPlayer.displayName = 'FallbackPlayer';

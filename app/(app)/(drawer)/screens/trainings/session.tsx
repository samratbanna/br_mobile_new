import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Platform,
  ScrollView,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {Stack, useIsFocused, useLocalSearchParams, useRouter} from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useQueryClient} from '@tanstack/react-query';
import {LucideIcon, RefreshCw, Video} from 'lucide-react-native';
import {Press} from '~/components/ds';
import {CompletePopup} from '~/components/training/CompletePopup';
import {FallbackPlayer} from '~/components/training/FallbackPlayer';
import {HtmlBlock} from '~/components/training/HtmlBlock';
import {SessionsPanel} from '~/components/training/SessionsPanel';
import {WebPlayer} from '~/components/training/WebPlayer';
import {ArrowLeft, ArrowRight, BookOpen, Check} from '~/components/training/icons';
import type {PlayerEvent, PlayerHandle, PlayerItem} from '~/components/training/player';
import {TrainingResources} from '~/components/training/rows';
import {BRAND, TS, clockTime, flex} from '~/components/training/theme';
import {useRootBackground} from '~/hooks/useRootBackground';
import {useFullscreenPage} from '~/store/fullscreen.store';
import {showInfoToast} from '~/lib/Toast';
import {flattenSessions, sessionNumbers, toRichHtml} from '~/lib/training';
import {flushWatchQueue, hasWaitingWatch, onWatchSaved, queueWatch} from '~/lib/watchQueue';
import {FULL_WATCH_PCT, WatchData} from '~/lib/watchTracker';
import {
  TRAINING_QUERY_KEY,
  fetchTrainingPlayback,
  saveTrainingBookmark,
  useTrainingCurriculum,
  useTrainingResources,
} from '~/services/training.service';
import NetworkStatusBanner from '../networkStatus';

const SAVE_EVERY_MS = 15000;
/** The player answers a "flush" well inside this time */
const FLUSH_MS = 150;
/** A media link lives 5 minutes. After one silent renewal in this time, show the message. */
const RENEW_GAP_MS = 60000;

/**
 * One session, as on the web (`LessonPage.js`, `lesson-ui.css`): title,
 * player, description, files, Previous / Mark As Complete / Next.
 *
 * What was watched goes through `lib/watchQueue.ts`: it is on the phone within
 * 5 seconds and sent every 15 seconds, or later when there is no internet.
 */
const SessionView = ({trainingId, lessonId, from}: {trainingId: string; lessonId: string; from?: string}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const queryClient = useQueryClient();
  const {data, isLoading, isError, refetch} = useTrainingCurriculum(trainingId);
  const {data: resources} = useTrainingResources(trainingId);

  const sessions = useMemo(() => flattenSessions(data), [data]);
  const numbers = useMemo(() => sessionNumbers(data?.sections, data?.lessons), [data]);
  const labelOf = (l: any) => (l ? numbers.get(String(l._id)) || '' : '');
  const index = sessions.findIndex(l => String(l._id) === String(lessonId));
  const lesson = index >= 0 ? sessions[index] : null;
  const course = data?.course || {};
  const isAudio = lesson?.type === 'AUDIO';
  const isText = lesson?.type === 'TEXT';

  const [playback, setPlayback] = useState<any>(null);
  const [error, setError] = useState('');
  /** The shared player page can't be used on this phone / server */
  const [fallback, setFallback] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [audioHeight, setAudioHeight] = useState(560);
  const [watchPct, setWatchPct] = useState(0);
  /**
   * 90% was reached now: the button stays until it is pressed. The server has
   * completed the session already, but the "Well done" window opens on the press.
   */
  const [markDue, setMarkDue] = useState(false);
  const [doneNow, setDoneNow] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [box, setBox] = useState({w: 0, h: 0});

  const playerRef = useRef<PlayerHandle>(null);
  const extraAudioRef = useRef<PlayerHandle>(null);
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const visitRef = useRef<string | null>(null);
  const positionRef = useRef(0);
  const durationRef = useRef(0);
  const seenRef = useRef(new Set<number>());
  const doneRef = useRef(false);
  const renewedAt = useRef(0);
  const resumeShown = useRef(false);
  const openedSaved = useRef(false);
  const leaving = useRef(false);
  const dueSent = useRef(false);

  doneRef.current = !!lesson?.progress?.isCompleted;

  const refreshLists = useCallback(
    () => queryClient.invalidateQueries({queryKey: [TRAINING_QUERY_KEY]}),
    [queryClient],
  );

  // ── what to play ──

  /** Sessions without a player (text, no video yet): opening them is all there is to save */
  const saveOpened = useCallback(() => {
    if (openedSaved.current) return;
    openedSaved.current = true;
    queueWatch({lessonId, opened: true}).then(flushWatchQueue);
  }, [lessonId]);

  const loadPlayback = useCallback(
    async (renew = false) => {
      if (!lesson) return;
      setError('');
      if (lesson.type === 'TEXT' || (lesson.type === 'VIDEO' && lesson.hasVideo === false)) {
        setPlayback({noVideo: lesson.type === 'VIDEO'});
        saveOpened();
        return;
      }
      if (!renew) setPlayback(null);
      try {
        const res = await fetchTrainingPlayback(lessonId, renew);
        if (!renew) {
          visitRef.current = res?.visitId || null;
          positionRef.current = Number(res?.watch?.lastPositionSec) || Number(lesson.progress?.lastPositionSec) || 0;
          durationRef.current = Number(res?.watch?.durationSec) || Number(lesson.durationSec) || 0;
          seenRef.current = new Set(res?.watch?.buckets || []);
        }
        setPlayback(res);
      } catch (e: any) {
        if (e?.code === 'VIDEO_NOT_AVAILABLE') {
          setPlayback({noVideo: true});
          return;
        }
        const reason = e?.message?.message || e?.message;
        setError(
          typeof reason === 'string' && !/_ERROR$/.test(reason)
            ? reason
            : 'Check your internet connection and try again.',
        );
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson?._id, lessonId, saveOpened],
  );

  useEffect(() => {
    loadPlayback();
  }, [loadPlayback]);

  const item = useMemo<PlayerItem | null>(() => {
    if (!playback || !lesson || playback.noVideo) return null;
    const base = {tag: String(lessonId), title: lesson.title, track: true};
    if (lesson.type === 'AUDIO') {
      const audio = playback.audio?.url ? playback.audio : playback.url ? {url: playback.url, title: lesson.title} : null;
      return audio
        ? {...base, kind: 'audio', audio, subtitle: course.title, poster: lesson.thumbnail || course.thumbnail}
        : null;
    }
    if (playback.youtubeVideoId)
      return {...base, kind: 'video', youtubeId: playback.youtubeVideoId, poster: lesson.thumbnail};
    if (playback.url)
      return {...base, kind: 'video', src: playback.url, poster: lesson.thumbnail || course.thumbnail};
    return null;
    // only a new playback answer is a reason to load the player again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback]);

  /** Audio under a video: measured on its own, it never completes the session */
  const extraAudio = useMemo<PlayerItem | null>(
    () =>
      playback?.audio?.url && !isAudio && !isText
        ? {tag: `${lessonId}:audio`, kind: 'audio', audio: playback.audio, subtitle: course.title, track: true}
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playback],
  );

  const getStart = useCallback(
    () => ({
      startAt: positionRef.current,
      watched: {buckets: [...seenRef.current], durationSec: durationRef.current},
    }),
    [],
  );

  // ── full screen ──

  const setFullscreen = useCallback((on: boolean) => {
    // Android turns the phone; the iPhone app is portrait only, there the picture is turned
    if (Platform.OS === 'android')
      ScreenOrientation.lockAsync(
        on ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP,
      ).catch(() => {});
    if (on) scrollRef.current?.scrollTo({y: 0, animated: false});
    setFull(on);
    if (!on) {
      const y = scrollY.current;
      setTimeout(() => scrollRef.current?.scrollTo({y, animated: false}), 60);
    }
  }, []);

  const fullRef = useRef(false);
  fullRef.current = full;
  useEffect(
    () => () => {
      if (fullRef.current && Platform.OS === 'android')
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    },
    [],
  );

  // ── watching ──

  const onPlayer = useCallback(
    (e: PlayerEvent) => {
      switch (e.type) {
        case 'watch': {
          (e.watch.buckets || []).forEach(b => seenRef.current.add(b));
          if (e.watch.positionSec !== undefined) positionRef.current = e.watch.positionSec;
          if (e.watch.durationSec) durationRef.current = e.watch.durationSec;
          const kept = queueWatch({lessonId, visitId: visitRef.current, ...e.watch});
          // the phone stops the app's timers in the background, so send at once
          if (AppState.currentState !== 'active') kept.then(flushWatchQueue);
          break;
        }
        case 'coverage':
          setWatchPct(e.pct);
          if (e.pct >= FULL_WATCH_PCT && !doneRef.current) {
            setMarkDue(true);
            // tell the server at once, not at the next 15 seconds: it completes the session
            if (!dueSent.current) {
              dueSent.current = true;
              playerRef.current?.flush();
              setTimeout(flushWatchQueue, FLUSH_MS);
            }
          }
          break;
        case 'status':
          if (e.status === 'playing') extraAudioRef.current?.pause();
          if (e.status === 'ended') flushWatchQueue();
          break;
        case 'resumed':
          if (!resumeShown.current)
            showInfoToast(`Resuming from ${clockTime(e.at)}`, undefined, {visibilityTime: 2000});
          resumeShown.current = true;
          break;
        case 'fullscreen':
          setFullscreen(e.on);
          break;
        case 'size':
          if (e.height > 0) setAudioHeight(e.height);
          break;
        case 'error':
          if (e.reason === 'NOTHING_TO_PLAY') {
            setError('There is nothing to play in this session.');
          } else if (Date.now() - renewedAt.current > RENEW_GAP_MS) {
            renewedAt.current = Date.now();
            loadPlayback(true);
          } else {
            setFullscreen(false);
            setError('Reload to continue from where you left off.');
          }
      }
    },
    [lessonId, loadPlayback, setFullscreen],
  );

  /** What was heard of the audio under the video */
  const onExtraWatch = useCallback(
    (watch: WatchData) => {
      const kept = queueWatch({lessonId, visitId: visitRef.current, media: 'AUDIO', ...watch});
      if (AppState.currentState !== 'active') kept.then(flushWatchQueue);
    },
    [lessonId],
  );

  const onQuestion = useCallback(
    async (type: 'refresh' | 'bookmark', msg: any) => {
      if (type === 'bookmark') return saveTrainingBookmark(lessonId, !!msg.saved);
      return (await fetchTrainingPlayback(lessonId, true))?.audio;
    },
    [lessonId],
  );

  useEffect(() => {
    // the server completed it (90% watched): new ticks in the lists
    const stop = onWatchSaved((savedId, result) => {
      if (savedId === String(lessonId) && result?.isCompleted && !doneRef.current) refreshLists();
    });
    const timer = setInterval(flushWatchQueue, SAVE_EVERY_MS);
    return () => {
      stop();
      clearInterval(timer);
      flushWatchQueue().then(refreshLists);
    };
  }, [lessonId, refreshLists]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') return;
      playerRef.current?.flush();
      extraAudioRef.current?.flush();
      if (state === 'background' && !isAudio) playerRef.current?.pause();
      flushWatchQueue();
    });
    return () => sub.remove();
  }, [isAudio]);

  /** First get the last seconds from the players, then leave the page */
  const leave = useCallback(
    (go: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      playerRef.current?.flush();
      extraAudioRef.current?.flush();
      setTimeout(go, FLUSH_MS);
      setTimeout(() => {
        leaving.current = false;
      }, 1200);
    },
    [],
  );
  const goBack = useCallback(() => leave(() => router.back()), [leave, router]);
  const goTo = (target: any) => {
    if (!target) return;
    leave(() =>
      router.replace({
        pathname: '/screens/trainings/session',
        params: {trainingId, lessonId: target._id, ...(from ? {from} : {})},
      }),
    );
  };
  const goToAll = () =>
    leave(() =>
      from === 'training'
        ? router.back()
        : router.replace({pathname: '/screens/trainings/[id]', params: {id: trainingId}}),
    );

  // Android back button: first out of full screen, then out of the page
  useEffect(() => {
    if (!focused) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (full) setFullscreen(false);
      else goBack();
      return true;
    });
    return () => sub.remove();
  }, [focused, full, goBack, setFullscreen]);

  /** "Mark As Complete": the only place where the "Well done" window opens */
  const markComplete = () => {
    playerRef.current?.flush();
    setDoneNow(true);
    setMarkDue(false);
    setCelebrate(true);
    setTimeout(async () => {
      await queueWatch({
        lessonId,
        visitId: visitRef.current,
        isCompleted: true,
        ...(positionRef.current ? {positionSec: positionRef.current} : {}),
      });
      await flushWatchQueue();
      if (hasWaitingWatch(String(lessonId)))
        showInfoToast('No internet', "Your progress is saved on this phone. It is sent when you're back online.");
      refreshLists();
    }, FLUSH_MS);
  };

  useRootBackground(full ? '#000000' : '#ffffff');
  // the iPhone keeps its safe area: there the picture is turned inside the portrait screen
  const wholeScreen = full && Platform.OS === 'android';
  useEffect(() => {
    useFullscreenPage.setState({on: wholeScreen});
    return () => useFullscreenPage.setState({on: false});
  }, [wholeScreen]);

  // ── page ──

  const page = (children: React.ReactNode) => (
    <View
      style={{flex: 1, paddingTop: full ? 0 : insets.top, backgroundColor: full ? '#000' : '#fff'}}
      onLayout={e => {
        const {width: w, height: h} = e.nativeEvent.layout;
        setBox(b => (b.w === w && b.h === h ? b : {w, h}));
      }}>
      <Stack.Screen options={{gestureEnabled: !full}} />
      {focused ? <StatusBar style={full || panelOpen ? 'light' : 'dark'} hidden={full} /> : null}
      {children}
      {full ? null : <NetworkStatusBanner top={64} />}
    </View>
  );

  const header = (
    <View style={{height: 64, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff'}}>
      <GhostButton label="Back" onPress={goBack}>
        <ArrowLeft size={20} />
      </GhostButton>
      <Text
        numberOfLines={1}
        style={{flex: 1, paddingLeft: 8, fontFamily: flex.regular, fontSize: 16, lineHeight: 24, color: '#71767F'}}>
        {labelOf(lesson)}
      </Text>
      <GhostButton label="Show sessions" onPress={() => setPanelOpen(true)}>
        <BookOpen size={20} />
      </GhostButton>
    </View>
  );

  if (!lesson)
    return page(
      <View style={{flex: 1}}>
        <View style={{height: 64, justifyContent: 'center'}}>
          <View style={{flexDirection: 'row'}}>
            <GhostButton label="Back" onPress={() => router.back()}>
              <ArrowLeft size={20} />
            </GhostButton>
          </View>
        </View>
        {isLoading ? (
          <ActivityIndicator color={BRAND} size="large" style={{marginTop: 80}} />
        ) : (
          <View style={{alignItems: 'center', paddingTop: 80, paddingHorizontal: 24, gap: 8}}>
            <Text style={{fontFamily: flex.semibold, fontSize: 19, lineHeight: 24, color: '#0F131A'}}>
              {isError ? "Couldn't load this session" : 'Session not found'}
            </Text>
            <Text style={[TS.body, {color: '#71767F', textAlign: 'center'}]}>
              {isError ? 'Check your internet connection and try again.' : 'It may have been moved or removed.'}
            </Text>
            {isError ? (
              <View style={{marginTop: 8, borderRadius: 999, backgroundColor: '#000'}}>
                <Press onPress={() => refetch()} accessibilityRole="button" style={{paddingVertical: 12, paddingHorizontal: 20}}>
                  <Text style={[TS.title8, {color: '#fff'}]}>Try again</Text>
                </Press>
              </View>
            ) : null}
          </View>
        )}
      </View>,
    );

  const playerW = Math.max(0, box.w - 32);
  const playerH = Math.round((playerW * 9) / 16);
  const useWeb = !!playback?.playerUrl && !fallback;
  /** The audio card has its own height and shape; everything else is a 16:9 box */
  const audioCard = isAudio && !!item && !error && (playerReady || !useWeb);
  /** iPhone: the picture is turned inside the portrait screen */
  const turned = full && Platform.OS === 'ios' && box.h > box.w;

  const playerBox: ViewStyle = full
    ? {width: box.w, height: box.h, backgroundColor: '#000', overflow: 'hidden'}
    : {
        marginHorizontal: 8,
        marginBottom: 40,
        height: audioCard ? (useWeb ? audioHeight : undefined) : playerH,
        borderRadius: audioCard ? 0 : 20,
        overflow: 'hidden',
        backgroundColor: audioCard ? '#fff' : '#000',
      };
  const turnBox: ViewStyle = turned
    ? {
        position: 'absolute',
        width: box.h,
        height: box.w,
        left: (box.w - box.h) / 2,
        top: (box.h - box.w) / 2,
        transform: [{rotate: '90deg'}],
        // the camera is on the left now; the same space on the right keeps the picture in the middle
        paddingLeft: insets.top,
        paddingRight: Math.max(0, insets.top - insets.bottom),
      }
    : {
        flex: audioCard && !useWeb ? undefined : 1,
        // the same space on both sides: clear of the camera, and the picture stays in the middle
        paddingHorizontal: wholeScreen ? Math.max(insets.left, insets.right) : 0,
      };

  const stage = () => {
    if (playback?.noVideo)
      return (
        <StageMessage
          icon={Video}
          title="Video not available"
          text="This session doesn't have a video yet. Check back later."
        />
      );
    if (error)
      return (
        <StageMessage
          icon={RefreshCw}
          title={isAudio ? 'This audio link has expired' : 'This video link has expired'}
          text={error}
          button={isAudio ? 'Reload audio' : 'Reload video'}
          onPress={() => {
            setPlayback(null);
            setPlayerReady(false);
            loadPlayback(!!visitRef.current);
          }}
        />
      );
    if (!playback) return <StageLoading text={isAudio ? 'Loading audio…' : 'Loading video…'} />;
    if (!item) return <StageMessage icon={Video} text="Nothing to play in this session." />;
    if (useWeb)
      return (
        <>
          <WebPlayer
            ref={playerRef}
            url={playback.playerUrl}
            item={item}
            getStart={getStart}
            fullscreen={full}
            onEvent={onPlayer}
            onReady={() => setPlayerReady(true)}
            onUnavailable={() => setFallback(true)}
            onQuestion={onQuestion}
          />
          {playerReady ? null : <StageLoading over text={isAudio ? 'Loading audio…' : 'Loading video…'} />}
        </>
      );
    // a renewed link needs a new player here
    return (
      <FallbackPlayer
        key={item.src || item.audio?.url || item.youtubeId}
        ref={playerRef}
        item={item}
        getStart={getStart}
        width={playerW}
        height={playerH}
        onEvent={onPlayer}
      />
    );
  };

  const hidden: ViewStyle | null = full ? {display: 'none'} : null;
  const sessionResources = (resources || []).filter(
    (r: any) => !r.lessonId || String(r.lessonId) === String(lessonId),
  );
  const doneCount = sessions.filter(l => l.progress?.isCompleted || (doneNow && String(l._id) === String(lessonId))).length;
  const prev = index > 0 ? sessions[index - 1] : null;
  const next = index < sessions.length - 1 ? sessions[index + 1] : null;

  const watchGated = (isAudio || (lesson.type === 'VIDEO' && lesson.hasVideo !== false)) && !playback?.noVideo;
  const shownPct = Math.min(100, Math.max(Number(lesson.progress?.coveragePct) || 0, watchPct));
  const waitingForWatch = watchGated && shownPct < FULL_WATCH_PCT;
  const showCompleted = (!!lesson.progress?.isCompleted || doneNow) && !markDue;

  return page(
    <>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!full}
        bounces={!full}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={100}
        onScroll={e => {
          if (!fullRef.current) scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={full ? {height: box.h} : {flexGrow: 1}}>
        <View style={hidden}>{header}</View>

        <View style={full ? null : {flexGrow: 1, paddingHorizontal: 8, marginBottom: 24}}>
          <View style={[{paddingVertical: 40, paddingHorizontal: 8}, hidden]}>
            <Text
              accessibilityRole="header"
              style={{fontFamily: flex.semibold, fontSize: 28, lineHeight: 34, textAlign: 'center', color: '#000'}}>
              {lesson.title}
            </Text>
          </View>

          {isText ? (
            <View style={{paddingHorizontal: 8, marginBottom: 40}}>
              <HtmlBlock html={lesson.contentHtml || '<p>No content</p>'} />
            </View>
          ) : box.w ? (
            // these two boxes stay the same in full screen: another tree would start the player again
            <View style={playerBox}>
              <View style={turnBox}>{stage()}</View>
            </View>
          ) : null}

          <View style={hidden}>
            {lesson.description ? (
              <View style={{paddingHorizontal: 8, marginBottom: 40}}>
                <HtmlBlock html={toRichHtml(lesson.description)} />
              </View>
            ) : null}

            {extraAudio && playback?.playerUrl ? (
              <ExtraAudio
                ref={extraAudioRef}
                url={playback.playerUrl}
                item={extraAudio}
                width={playerW}
                onPlaying={() => playerRef.current?.pause()}
                onWatch={onExtraWatch}
                onQuestion={onQuestion}
              />
            ) : null}

            {sessionResources.length ? (
              <View style={{paddingHorizontal: 8}}>
                <Text
                  style={{
                    fontFamily: flex.semibold,
                    fontSize: 20,
                    lineHeight: 25,
                    color: '#0F0F10',
                    paddingHorizontal: 4,
                    marginBottom: 16,
                  }}>
                  {sessionResources.length} {sessionResources.length === 1 ? 'Resource' : 'Resources'}
                </Text>
                <TrainingResources resources={sessionResources} grouped={false} tone="light" />
              </View>
            ) : null}
          </View>
        </View>

        <View
          style={[
            {
              minHeight: 80,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#fff',
              borderTopWidth: 1,
              borderTopColor: '#F3F4F6',
            },
            hidden,
          ]}>
          <View style={{flex: 1, minWidth: 44, flexDirection: 'row'}}>
            <GhostButton label="Previous session" disabled={!prev} onPress={() => goTo(prev)}>
              <ArrowLeft size={20} />
            </GhostButton>
          </View>
          {showCompleted ? (
            <View
              accessible
              accessibilityLabel="Completed"
              style={{flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 14}}>
              <Check size={20} color="#18C176" />
              <Text style={[TS.title8, {color: '#41464F'}]}>Completed</Text>
            </View>
          ) : waitingForWatch ? (
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`${shownPct}% watched. Watch ${FULL_WATCH_PCT}% to mark this session as complete.`}
              accessibilityValue={{min: 0, max: 100, now: shownPct}}
              style={{
                minWidth: 148,
                paddingVertical: 12,
                paddingHorizontal: 18,
                borderRadius: 999,
                overflow: 'hidden',
                alignItems: 'center',
                backgroundColor: '#F3F4F6',
              }}>
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${shownPct}%`,
                  backgroundColor: BRAND,
                  opacity: 0.16,
                }}
              />
              <Text style={[TS.title8, {color: '#41464F', fontVariant: ['tabular-nums']}]}>{shownPct}% watched</Text>
            </View>
          ) : (
            <Press
              accessibilityRole="button"
              onPress={markComplete}
              style={({pressed}) => ({
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 999,
                backgroundColor: pressed ? '#292D38' : '#000',
              })}>
              <Text style={[TS.title8, {color: '#fff'}]}>Mark As Complete</Text>
            </Press>
          )}
          <View style={{flex: 1, minWidth: 44, flexDirection: 'row', justifyContent: 'flex-end'}}>
            <GhostButton label="Next session" disabled={!next} onPress={() => goTo(next)}>
              <ArrowRight size={20} />
            </GhostButton>
          </View>
        </View>
      </ScrollView>

      <SessionsPanel
        visible={panelOpen}
        trainingId={trainingId}
        data={data}
        resources={resources || []}
        currentId={lessonId}
        done={doneCount}
        total={sessions.length}
        onClose={() => setPanelOpen(false)}
        onOpen={l => {
          setPanelOpen(false);
          if (String(l._id) !== String(lessonId)) goTo(l);
        }}
      />

      <CompletePopup
        visible={celebrate}
        label={labelOf(lesson)}
        title={lesson.title}
        thumbnail={lesson.thumbnail || course.thumbnail}
        hasNext={!!next}
        nextLabel={labelOf(next)}
        onContinue={() => {
          setCelebrate(false);
          goTo(next);
        }}
        onAll={() => {
          setCelebrate(false);
          goToAll();
        }}
        onClose={() => setCelebrate(false)}
      />
    </>,
  );
};

/** Round button without a background: back, sessions, previous, next (web: `.mvb`) */
const GhostButton = ({
  label,
  disabled,
  onPress,
  children,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{disabled: !!disabled}}
    disabled={disabled}
    hitSlop={8}
    onPress={onPress}
    style={({pressed}) => ({
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: pressed ? 'rgba(0,0,0,0.1)' : 'transparent',
      opacity: disabled ? 0.35 : 1,
    })}>
    {children}
  </Press>
);

const stageStyle: ViewStyle = {
  flex: 1,
  minHeight: 150,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 11,
  padding: 24,
  backgroundColor: '#000',
};

const StageLoading = ({text, over}: {text: string; over?: boolean}) => (
  <View style={[stageStyle, over ? {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0} : null]}>
    <ActivityIndicator color="#fff" size="large" />
    <Text style={{fontFamily: flex.regular, fontSize: 14, lineHeight: 20, color: '#C5C9CC'}}>{text}</Text>
  </View>
);

const StageMessage = ({
  icon: Icon,
  title,
  text,
  button,
  onPress,
}: {
  icon: LucideIcon;
  title?: string;
  text: string;
  button?: string;
  onPress?: () => void;
}) => (
  <View style={[stageStyle, {padding: 16}]}>
    <Icon size={40} color="#fff" strokeWidth={2} />
    {title ? (
      <Text style={{fontFamily: flex.semibold, fontSize: 19, lineHeight: 24, color: '#fff', textAlign: 'center'}}>
        {title}
      </Text>
    ) : null}
    <Text style={{fontFamily: flex.regular, fontSize: 14, lineHeight: 20, color: '#C5C9CC', textAlign: 'center'}}>
      {text}
    </Text>
    {button ? (
      <Press
        accessibilityRole="button"
        onPress={onPress}
        style={({pressed}) => ({
          height: 36,
          paddingHorizontal: 16,
          borderRadius: 18,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: pressed ? '#F2F2F2' : '#fff',
        })}>
        <RefreshCw size={16} color="#0F0F10" />
        <Text style={{fontFamily: flex.semibold, fontSize: 14, lineHeight: 18, color: '#0F0F10'}}>{button}</Text>
      </Press>
    ) : null}
  </View>
);

/** The audio card under a video */
const ExtraAudio = React.forwardRef<
  PlayerHandle,
  {
    url: string;
    item: PlayerItem;
    width: number;
    onPlaying: () => void;
    onWatch: (watch: WatchData) => void;
    onQuestion: (type: 'refresh' | 'bookmark', msg: any) => Promise<any>;
  }
>(({url, item, width, onPlaying, onWatch, onQuestion}, ref) => {
  const [height, setHeight] = useState(560);
  const [fallback, setFallback] = useState(false);
  // from the beginning on each visit; a player that has to load again continues where it was
  const positionRef = useRef(0);
  const start = useCallback(() => ({startAt: positionRef.current, watched: {buckets: [], durationSec: 0}}), []);
  const onEvent = (e: PlayerEvent) => {
    if (e.type === 'watch') {
      if (e.watch.positionSec !== undefined) positionRef.current = e.watch.positionSec;
      onWatch(e.watch);
    }
    if (e.type === 'size' && e.height > 0) setHeight(e.height);
    if (e.type === 'status' && e.status === 'playing') onPlaying();
  };
  return (
    <View style={{marginHorizontal: 8, marginBottom: 40, ...(fallback ? {} : {height})}}>
      {fallback ? (
        <FallbackPlayer ref={ref} item={item} getStart={start} width={width} height={64} onEvent={onEvent} />
      ) : (
        <WebPlayer
          ref={ref}
          url={url}
          item={item}
          getStart={start}
          onEvent={onEvent}
          onUnavailable={() => setFallback(true)}
          onQuestion={onQuestion}
        />
      )}
    </View>
  );
});
ExtraAudio.displayName = 'ExtraAudio';

/** Each session is its own page: Next / Previous start with a fresh player */
export default function SessionScreen() {
  const {trainingId, lessonId, from} = useLocalSearchParams<{trainingId: string; lessonId: string; from?: string}>();
  return (
    <SessionView
      key={String(lessonId)}
      trainingId={String(trainingId)}
      lessonId={String(lessonId)}
      from={from ? String(from) : undefined}
    />
  );
}

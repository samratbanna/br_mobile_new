import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Dimensions, ScrollView, TouchableOpacity} from 'react-native';
import YoutubePlayer, {YoutubeIframeRef} from 'react-native-youtube-iframe';
import {Image} from 'expo-image';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {useQueryClient} from '@tanstack/react-query';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArrowLeft, ArrowRight, BookOpen, CheckCircle2, RefreshCw, VideoOff} from 'lucide-react-native';
import {size} from 'lodash';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {CommonLoader} from '~/components/commonLoader';
import {ResourceList} from '~/components/training/ResourceList';
import {HtmlBlock} from '~/components/training/HtmlBlock';
import {MediaTick, MediaWebPlayer} from '~/components/training/MediaWebPlayer';
import {SessionCompleteModal, SessionList, SessionsSheet, T} from '~/components/training/ui';
import {flattenSessions, htmlToText, sessionNumbers} from '~/lib/training';
import {
  TRAINING_QUERY_KEY,
  fetchTrainingPlayback,
  saveTrainingProgress,
  useTrainingCurriculum,
  useTrainingResources,
} from '~/services/training.service';
import Header from '../header';
import EmptyScreen from '../emptyScreen';

// Player web jaisa — 16px andar, gol kone
const W = Dimensions.get('screen').width - 32;
const PLAYER_H = Math.round((W * 9) / 16);
const SAVE_EVERY = 15000;

/**
 * Ek session — web ke lesson player jaisa: player, description, resources,
 * Mark complete, Previous / Next. Progress har 15 sec + screen chhodne pe,
 * 90% dekhne pe apne aap complete.
 */
const SessionView = ({trainingId, lessonId}: {trainingId: string; lessonId: string}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {data, isLoading} = useTrainingCurriculum(trainingId);
  const {data: resources} = useTrainingResources(trainingId);

  const sessions = useMemo(() => flattenSessions(data), [data]);
  const numbers = useMemo(() => sessionNumbers(data?.sections, data?.lessons), [data]);
  const index = sessions.findIndex(l => String(l._id) === String(lessonId));
  const lesson = index >= 0 ? sessions[index] : null;

  const [playback, setPlayback] = useState<any>(null);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const celebratedRef = useRef(false);

  const ytRef = useRef<YoutubeIframeRef>(null);
  const watchedRef = useRef(0);
  const lastTRef = useRef<number | null>(null);
  const posRef = useRef(0);
  const completedRef = useRef(false);
  const startRef = useRef(0);

  // curriculum aate hi pichli position / complete state
  useEffect(() => {
    if (!lesson) return;
    completedRef.current = !!lesson.progress?.isCompleted;
    setCompleted(completedRef.current);
    startRef.current = lesson.progress?.lastPositionSec || 0;
    posRef.current = startRef.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?._id]);

  const refreshLists = useCallback(
    () => queryClient.invalidateQueries({queryKey: [TRAINING_QUERY_KEY]}),
    [queryClient],
  );

  const flush = useCallback(
    (markDone = false) => {
      const watched = Math.round(watchedRef.current);
      if (!watched && !markDone) return;
      watchedRef.current = 0;
      saveTrainingProgress({
        lessonId,
        positionSec: Math.round(posRef.current || 0),
        watchedSec: watched,
        ...(markDone ? {isCompleted: true} : {}),
      });
    },
    [lessonId],
  );

  const markComplete = useCallback(
    async (silent = false) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setCompleted(true);
      const watched = Math.round(watchedRef.current);
      watchedRef.current = 0;
      await saveTrainingProgress({
        lessonId,
        positionSec: Math.round(posRef.current || 0),
        watchedSec: watched,
        isCompleted: true,
      });
      refreshLists();
      if (!silent) showDone();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonId, refreshLists],
  );

  /** Complete wala modal — ek session me ek hi baar (90% pe chupchap complete, khatam hone pe modal) */
  const showDone = useCallback(() => {
    if (celebratedRef.current) return;
    celebratedRef.current = true;
    setCelebrate(true);
  }, []);

  const onEnded = useCallback(async () => {
    await markComplete(true);
    showDone();
  }, [markComplete, showDone]);

  const onTick = useCallback(
    (t: number, d: number, playing: boolean) => {
      if (playing && lastTRef.current !== null) {
        const delta = t - lastTRef.current;
        // seek pe jump aata hai — sirf normal chalna gina jaata hai
        if (delta > 0 && delta <= 10) watchedRef.current += delta;
      }
      lastTRef.current = t;
      posRef.current = t;
      if (d && t / d >= 0.9 && !completedRef.current) markComplete(true);
    },
    [markComplete],
  );

  const loadPlayback = useCallback(
    async (refresh = false) => {
      if (!lesson) return;
      setError('');
      if (lesson.type === 'TEXT') {
        setPlayback({type: 'TEXT'});
        // "Continue" isi session pe aaye
        if (!refresh) saveTrainingProgress({lessonId});
        return;
      }
      if (lesson.type === 'VIDEO' && lesson.hasVideo === false) {
        setPlayback({type: 'VIDEO', noVideo: true});
        return;
      }
      setLoadingPlayback(true);
      try {
        const res = await fetchTrainingPlayback(lessonId, refresh);
        if (refresh) startRef.current = posRef.current;
        setPlayback(res);
      } catch (e: any) {
        if (e?.code === 'VIDEO_NOT_AVAILABLE') setPlayback({type: 'VIDEO', noVideo: true});
        else setError(e?.message?.message || e?.message || "Couldn't load this session");
      } finally {
        setLoadingPlayback(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson?._id, lessonId],
  );

  useEffect(() => {
    loadPlayback(false);
  }, [loadPlayback]);

  // har 15 sec progress, aur screen chhodne pe aakhri baar
  useEffect(() => {
    const timer = setInterval(() => flush(), SAVE_EVERY);
    return () => {
      clearInterval(timer);
      flush();
      refreshLists();
    };
  }, [flush, refreshLists]);

  // YouTube ka position — player khud event nahi deta, isliye poll
  useEffect(() => {
    if (!ytPlaying) return;
    const timer = setInterval(async () => {
      try {
        const [t, d] = await Promise.all([
          ytRef.current?.getCurrentTime(),
          ytRef.current?.getDuration(),
        ]);
        onTick(Number(t || 0), Number(d || 0), true);
      } catch (e) {
        // player abhi tayyar nahi
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [ytPlaying, onTick]);

  const onMedia = (e: MediaTick) => {
    if (e.type === 'tick') onTick(Number(e.t || 0), Number(e.d || 0), !!e.playing);
    if (e.type === 'ended') {
      posRef.current = Number(e.t || 0);
      onEnded();
    }
    // signed link expire (5 min) — naya link, wahi position
    if (e.type === 'error') loadPlayback(true);
  };

  const go = (target: any) => {
    if (!target) return;
    flush();
    router.replace({pathname: '/screens/trainings/session', params: {trainingId, lessonId: target._id}});
  };

  if (isLoading) return <CommonLoader />;
  if (!lesson)
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: 'white'}}>
        <Header title={data?.course?.title || 'Training'} />
        <EmptyScreen title="Session not found" icon="noData" />
      </SafeAreaView>
    );

  const sessionResources = (resources || []).filter(
    (r: any) => !r.lessonId || String(r.lessonId) === String(lessonId),
  );
  const description = htmlToText(lesson.description);

  const renderStage = () => {
    if (lesson.type === 'TEXT') return null;
    return (
      <Box className="mx-4 overflow-hidden bg-black" style={{borderRadius: 20}}>
        {stage()}
      </Box>
    );
  };

  const stage = () => {
    if (loadingPlayback || (!playback && !error))
      return (
        <Box className="items-center justify-center bg-black" style={{height: PLAYER_H}}>
          <ActivityIndicator color="white" />
        </Box>
      );
    if (error)
      return (
        <Box className="items-center justify-center bg-black px-6" style={{height: PLAYER_H}}>
          <Text className="text-center text-sm color-white">{error}</Text>
          <TouchableOpacity
            onPress={() => loadPlayback(true)}
            className="mt-3 flex-row items-center rounded-full bg-white px-4 py-2">
            <RefreshCw size={16} color="black" />
            <Text className="ml-2 font-semibold text-black">Try again</Text>
          </TouchableOpacity>
        </Box>
      );
    if (playback?.noVideo)
      return (
        <Box className="items-center justify-center bg-black px-6" style={{height: PLAYER_H}}>
          <VideoOff size={32} color="white" />
          <Text className="mt-2 font-semibold color-white">Video not available</Text>
          <Text className="mt-1 text-center text-xs text-border2">
            This session doesn&apos;t have a video yet. Check back later.
          </Text>
        </Box>
      );
    if (playback?.youtubeVideoId)
      return (
        <Box className="bg-black" style={{height: PLAYER_H}}>
          <YoutubePlayer
            ref={ytRef}
            height={PLAYER_H}
            width={W}
            videoId={playback.youtubeVideoId}
            initialPlayerParams={{
              start: startRef.current > 5 ? Math.floor(startRef.current) : undefined,
              rel: false,
            }}
            onChangeState={(state: string) => {
              setYtPlaying(state === 'playing');
              if (state === 'ended') onEnded();
            }}
          />
        </Box>
      );
    if (playback?.url && lesson.type === 'AUDIO')
      return (
        <Box className="items-center bg-black pb-3 pt-5">
          {playback.audio?.cover || lesson.thumbnail ? (
            <Image
              source={{uri: playback.audio?.cover || lesson.thumbnail}}
              style={{width: 160, height: 160, borderRadius: 16}}
              contentFit="cover"
            />
          ) : null}
          <Box style={{width: W - 24, marginTop: 12}}>
            <MediaWebPlayer kind="audio" url={playback.url} start={startRef.current} height={64} onEvent={onMedia} />
          </Box>
        </Box>
      );
    if (playback?.url)
      return (
        <MediaWebPlayer
          kind="video"
          url={playback.url}
          start={startRef.current}
          poster={lesson.thumbnail}
          height={PLAYER_H}
          onEvent={onMedia}
        />
      );
    return (
      <Box className="items-center justify-center bg-black" style={{height: PLAYER_H}}>
        <Text className="color-white">Nothing to play in this session</Text>
      </Box>
    );
  };

  const prev = index > 0 ? sessions[index - 1] : null;
  const next = index < sessions.length - 1 ? sessions[index + 1] : null;

  const label = numbers.get(String(lesson._id));
  const doneCount = sessions.filter(l => l.progress?.isCompleted || (String(l._id) === String(lessonId) && completed)).length;

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}} edges={['top']}>
      <Header
        title={data?.course?.title || 'Training'}
        right={
          <TouchableOpacity hitSlop={10} onPress={() => setSheetOpen(true)} accessibilityLabel="All sessions">
            <BookOpen size={22} color={T.ink} />
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={{paddingBottom: 24}}>
        {/* Web jaisa: session ka naam upar, phir player */}
        <Box className="items-center px-5 pb-5 pt-6">
          {label ? <Text style={{fontSize: 13, fontWeight: '600', color: T.ink3}}>{label}</Text> : null}
          <Text style={{fontSize: 22, lineHeight: 28, fontWeight: '600', color: T.ink, textAlign: 'center', marginTop: 4}}>
            {lesson.title}
          </Text>
        </Box>

        {renderStage()}

        <Box className="px-4 pt-5">
          {lesson.type === 'TEXT' ? <HtmlBlock html={lesson.contentHtml || ''} /> : null}

          {description ? (
            <Text style={{fontSize: 15, lineHeight: 23, color: T.ink, letterSpacing: 0.2, marginTop: 4}}>{description}</Text>
          ) : null}

          {size(sessionResources) ? (
            <Box className="mt-7">
              <Text style={{fontSize: 18, fontWeight: '600', color: T.ink, marginBottom: 4}}>
                {sessionResources.length} {sessionResources.length === 1 ? 'Resource' : 'Resources'}
              </Text>
              <ResourceList resources={sessionResources} grouped={false} />
            </Box>
          ) : null}
        </Box>
      </ScrollView>

      {/* Neeche tiki patti — Previous | Mark complete | Next (web .lsnav) */}
      <Box
        className="flex-row items-center justify-between bg-white px-3"
        style={{minHeight: 72, borderTopWidth: 1, borderColor: T.panel}}>
        <TouchableOpacity
          disabled={!prev}
          onPress={() => go(prev)}
          className="flex-row items-center rounded-full px-3 py-2"
          style={{opacity: prev ? 1 : 0.35}}>
          <ArrowLeft size={16} color={T.ink} />
          <Text style={{marginLeft: 6, fontSize: 14, fontWeight: '500', color: T.ink}}>Previous</Text>
        </TouchableOpacity>

        {completed ? (
          <Box className="flex-row items-center px-3 py-3">
            <CheckCircle2 size={18} color={T.done} />
            <Text style={{marginLeft: 6, fontSize: 14, fontWeight: '500', color: T.ink2}}>Completed</Text>
          </Box>
        ) : (
          <TouchableOpacity onPress={() => markComplete(false)} className="rounded-full bg-black px-4 py-3">
            <Text style={{fontSize: 14, fontWeight: '500', color: 'white'}}>Mark as complete</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          disabled={!next}
          onPress={() => go(next)}
          className="flex-row items-center rounded-full px-3 py-2"
          style={{opacity: next ? 1 : 0.35}}>
          <Text style={{marginRight: 6, fontSize: 14, fontWeight: '500', color: T.ink}}>Next</Text>
          <ArrowRight size={16} color={T.ink} />
        </TouchableOpacity>
      </Box>

      <SessionsSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={data?.course?.title || 'Sessions'}
        done={doneCount}
        total={sessions.length}>
        <SessionList
          data={data}
          numbers={numbers}
          currentId={lessonId}
          onOpen={l => {
            setSheetOpen(false);
            if (String(l._id) !== String(lessonId)) go(l);
          }}
        />
      </SessionsSheet>

      <SessionCompleteModal
        visible={celebrate}
        label={label}
        thumbnail={lesson.thumbnail || data?.course?.thumbnail}
        next={next}
        nextLabel={next ? numbers.get(String(next._id)) : undefined}
        onNext={() => {
          setCelebrate(false);
          go(next);
        }}
        onAll={() => {
          setCelebrate(false);
          router.back();
        }}
        onClose={() => setCelebrate(false)}
      />
    </SafeAreaView>
  );
};

/** Har session alag mount — Next / Previous pe player ka saara state naya */
export default function SessionScreen() {
  const {trainingId, lessonId} = useLocalSearchParams<{trainingId: string; lessonId: string}>();
  return <SessionView key={String(lessonId)} trainingId={String(trainingId)} lessonId={String(lessonId)} />;
}

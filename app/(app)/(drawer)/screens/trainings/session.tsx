import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Dimensions, Pressable, ScrollView, Text, View} from 'react-native';
import YoutubePlayer, {YoutubeIframeRef} from 'react-native-youtube-iframe';
import {Image} from 'expo-image';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {useQueryClient} from '@tanstack/react-query';
import {BookOpen, Check, ChevronLeft, ChevronRight, ListVideo, LucideIcon, RefreshCw, VideoOff} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {ActionBar, Button, Card, EmptyState, GlassButton, InkHeader, Screen, T} from '~/components/ds';
import {ResourceList} from '~/components/training/ResourceList';
import {HtmlBlock} from '~/components/training/HtmlBlock';
import {MediaTick, MediaWebPlayer} from '~/components/training/MediaWebPlayer';
import {SessionCompleteModal, SessionList, SessionsSheet} from '~/components/training/ui';
import {fonts, palette, tones} from '~/lib/theme';
import {flattenSessions, htmlToText, sessionNumbers} from '~/lib/training';
import {
  TRAINING_QUERY_KEY,
  fetchTrainingPlayback,
  saveTrainingProgress,
  useTrainingCurriculum,
  useTrainingResources,
} from '~/services/training.service';
import NetworkStatusBanner from '../networkStatus';

// Player dark header ke andar — header ka 20px padding, gol kone
const W = Dimensions.get('screen').width - 40;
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

  if (isLoading)
    return (
      <Screen bottomInset={24} header={<InkHeader title="Training" onBack={() => router.back()} />}>
        <CommonLoader />
      </Screen>
    );
  if (!lesson)
    return (
      <Screen
        scroll
        bottomInset={24}
        header={<InkHeader title={data?.course?.title || 'Training'} onBack={() => router.back()} />}
        footer={<NetworkStatusBanner top={25} />}>
        <EmptyState icon={ListVideo} title="Session not found" subtitle="It may have been moved or removed." />
      </Screen>
    );

  const sessionResources = (resources || []).filter(
    (r: any) => !r.lessonId || String(r.lessonId) === String(lessonId),
  );
  const description = htmlToText(lesson.description);

  const renderStage = () => {
    if (lesson.type === 'TEXT') return null;
    return (
      <View style={{marginTop: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000'}}>
        {stage()}
      </View>
    );
  };

  const stage = () => {
    if (loadingPlayback || (!playback && !error))
      return (
        <View style={{height: PLAYER_H, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.inkSoft}}>
          <ActivityIndicator color={palette.highlight} />
        </View>
      );
    if (error)
      return (
        <View
          style={{
            height: PLAYER_H,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 24,
            gap: 12,
            backgroundColor: palette.inkSoft,
          }}>
          <Text style={{fontFamily: fonts.semibold, fontSize: 14, color: '#fff', textAlign: 'center'}}>{error}</Text>
          <Button variant="highlight" size="sm" icon={RefreshCw} label="Try again" onPress={() => loadPlayback(true)} />
        </View>
      );
    if (playback?.noVideo)
      return (
        <View
          style={{
            height: PLAYER_H,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 24,
            backgroundColor: palette.inkSoft,
          }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.inkLine,
            }}>
            <VideoOff size={26} color="#fff" />
          </View>
          <Text style={{fontFamily: fonts.bold, fontSize: 15, color: '#fff', marginTop: 10}}>Video not available</Text>
          <Text style={{fontFamily: fonts.medium, fontSize: 12, color: palette.inkMuted, marginTop: 4, textAlign: 'center'}}>
            This session doesn&apos;t have a video yet. Check back later.
          </Text>
        </View>
      );
    if (playback?.youtubeVideoId)
      return (
        <View style={{height: PLAYER_H, backgroundColor: '#000'}}>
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
        </View>
      );
    if (playback?.url && lesson.type === 'AUDIO')
      return (
        <View style={{alignItems: 'center', paddingTop: 20, paddingBottom: 12, backgroundColor: palette.inkSoft}}>
          {playback.audio?.cover || lesson.thumbnail ? (
            <Image
              source={{uri: playback.audio?.cover || lesson.thumbnail}}
              style={{width: 160, height: 160, borderRadius: 22}}
              contentFit="cover"
            />
          ) : null}
          <View style={{width: W - 24, marginTop: 12}}>
            <MediaWebPlayer kind="audio" url={playback.url} start={startRef.current} height={64} onEvent={onMedia} />
          </View>
        </View>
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
      <View style={{height: PLAYER_H, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.inkSoft}}>
        <Text style={{fontFamily: fonts.semibold, fontSize: 14, color: '#fff'}}>Nothing to play in this session</Text>
      </View>
    );
  };

  const prev = index > 0 ? sessions[index - 1] : null;
  const next = index < sessions.length - 1 ? sessions[index + 1] : null;

  const label = numbers.get(String(lesson._id));
  const doneCount = sessions.filter(l => l.progress?.isCompleted || (String(l._id) === String(lessonId) && completed)).length;

  const openFromList = (l: any) => {
    setSheetOpen(false);
    if (String(l._id) !== String(lessonId)) go(l);
  };

  return (
    <View style={{flex: 1, backgroundColor: palette.ink}}>
      <InkHeader
        compact
        title={data?.course?.title || 'Training'}
        subtitle={[label, sessions.length ? `${index + 1} of ${sessions.length}` : ''].filter(Boolean).join('  ·  ')}
        onBack={() => router.back()}
        right={<GlassButton icon={BookOpen} label="All sessions" onPress={() => setSheetOpen(true)} />}>
        {renderStage()}
      </InkHeader>

      {/* Light sheet — title, description, content, resources, sessions */}
      <ScrollView
        style={{flex: 1, backgroundColor: palette.canvas, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden'}}
        contentContainerStyle={{paddingTop: 24, paddingHorizontal: 16, paddingBottom: 110, gap: 16}}
        showsVerticalScrollIndicator={false}>
        <View style={{paddingHorizontal: 4}}>
          {label ? (
            <T variant="overline" color={palette.primaryText}>
              {label}
            </T>
          ) : null}
          <T variant="title" style={{fontSize: 21, marginTop: label ? 4 : 0}}>
            {lesson.title}
          </T>
          {completed ? (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8}}>
              <Check size={14} color={tones.success.fg} strokeWidth={3} />
              <T variant="caption" color={tones.success.fg} style={{fontFamily: fonts.bold}}>
                Completed
              </T>
            </View>
          ) : null}
          {description ? (
            <T variant="body" style={{marginTop: 8}}>
              {description}
            </T>
          ) : null}
        </View>

        {lesson.type === 'TEXT' ? (
          <Card>
            <HtmlBlock html={lesson.contentHtml || ''} />
          </Card>
        ) : null}

        {size(sessionResources) ? (
          <View style={{gap: 10}}>
            <T variant="heading" style={{paddingHorizontal: 4}}>
              {sessionResources.length} {sessionResources.length === 1 ? 'Resource' : 'Resources'}
            </T>
            <ResourceList resources={sessionResources} grouped={false} />
          </View>
        ) : null}

        {sessions.length > 1 ? (
          <View style={{gap: 10}}>
            <View style={{flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4}}>
              <T variant="heading">Sessions</T>
              <T variant="caption">
                {doneCount} / {sessions.length} completed
              </T>
            </View>
            <SessionList data={data} numbers={numbers} currentId={lessonId} onOpen={openFromList} />
          </View>
        ) : null}
      </ScrollView>

      {/* Floating bar — Previous | Mark as complete | Next */}
      <ActionBar>
        <NavButton icon={ChevronLeft} label="Previous session" disabled={!prev} onPress={() => go(prev)} />
        {completed ? (
          <View
            accessibilityRole="text"
            style={{
              flex: 1,
              height: 50,
              borderRadius: 15,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: tones.success.bg,
            }}>
            <Check size={18} color={tones.success.fg} strokeWidth={3} />
            <Text style={{fontFamily: fonts.extrabold, fontSize: 14, color: tones.success.fg}}>Completed</Text>
          </View>
        ) : (
          <Button label="Mark as complete" onPress={() => markComplete(false)} style={{flex: 1, height: 50, borderRadius: 15}} />
        )}
        <NavButton icon={ChevronRight} label="Next session" disabled={!next} onPress={() => go(next)} />
      </ActionBar>

      <SessionsSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={data?.course?.title || 'Sessions'}
        done={doneCount}
        total={sessions.length}>
        <SessionList data={data} numbers={numbers} currentId={lessonId} onOpen={openFromList} flat />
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
      <NetworkStatusBanner top={25} />
    </View>
  );
};

/** ActionBar ka square Previous / Next button */
const NavButton = ({
  icon: Icon,
  label,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{disabled: !!disabled}}
    disabled={disabled}
    onPress={onPress}
    style={({pressed}) => ({
      width: 50,
      height: 50,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.field,
      opacity: disabled ? 0.35 : pressed ? 0.75 : 1,
    })}>
    <Icon size={20} color={palette.text} strokeWidth={2} />
  </Pressable>
);

/** Har session alag mount — Next / Previous pe player ka saara state naya */
export default function SessionScreen() {
  const {trainingId, lessonId} = useLocalSearchParams<{trainingId: string; lessonId: string}>();
  return <SessionView key={String(lessonId)} trainingId={String(trainingId)} lessonId={String(lessonId)} />;
}

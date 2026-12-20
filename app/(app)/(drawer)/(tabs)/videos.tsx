import React from 'react';
import {Dimensions, FlatList, Pressable, RefreshControl, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {ChevronRight, FolderOpen, GraduationCap} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {Card, EmptyState, IconTile, InkHeader, Pill, Screen, SectionHeader, T} from '~/components/ds';
import {CourseTile, ProgressBar} from '~/components/training/ui';
import {fonts, palette, shadows} from '~/lib/theme';
import {useSessionContext} from '~/providers/session/ctx';
import {useTrainings} from '~/services/training.service';
import {durationText} from '~/lib/training';

const SCREEN_W = Dimensions.get('screen').width;
const HERO_W = Math.min(SCREEN_W - 32, 420);
const HEADER_OVERLAP = 68;

const isDone = (item: any) => (item.progressPercent || 0) >= 100;
const isStarted = (item: any) => item.completedLessons > 0 || !!item.lastLessonId;

/**
 * Learn tab (purana Videos) — dark header me summary (sirf loaded data se),
 * upar "Continue" card(s), phir saari trainings ki list: tile, sessions,
 * progress, Done / Not started pill.
 */
export default function TrainingsScreen() {
  const router = useRouter();
  const {user} = useSessionContext();
  const {data, isLoading, refetch, isFetching} = useTrainings();

  const open = (item: any) =>
    router.push({pathname: '/screens/trainings/[id]', params: {id: item.course?._id}});
  const resume = (item: any) =>
    item.lastLessonId && !isDone(item)
      ? router.push({
          pathname: '/screens/trainings/session',
          params: {trainingId: item.course?._id, lessonId: item.lastLessonId},
        })
      : open(item);

  const firstName = String(user?.name || '').trim().split(/\s+/)[0];
  const subtitle = firstName ? `Hi, ${firstName}` : 'Your trainings';

  if (isLoading)
    return (
      <Screen header={<InkHeader title="Learn" subtitle={subtitle} />}>
        <CommonLoader />
      </Screen>
    );
  if (!size(data))
    return (
      <Screen
        scroll
        header={<InkHeader title="Learn" subtitle={subtitle} />}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>
        <EmptyState
          icon={GraduationCap}
          title="No trainings yet"
          subtitle="Trainings from your team will show up here."
        />
      </Screen>
    );

  const list: any[] = data || [];
  const inProgress = list.filter(i => isStarted(i) && !isDone(i));
  const completed = list.filter(isDone).length;
  const sessionsDone = list.reduce((s, i) => s + (Number(i.completedLessons) || 0), 0);
  const sessionsTotal = list.reduce((s, i) => s + (Number(i.totalLessons) || 0), 0);
  // Kuch shuru na kiya ho to pehli training "Start here" ban ke upar aaye
  const hero = inProgress.length ? inProgress : list.filter(i => !isDone(i)).slice(0, 1);

  return (
    <Screen
      scroll
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
      header={
        <InkHeader title="Learn" subtitle={subtitle} overlap={hero.length ? HEADER_OVERLAP : 0}>
          <View style={{flexDirection: 'row', gap: 10, marginTop: 16}}>
            <HeaderStat value={`${completed}/${list.length}`} label="Trainings done" />
            <HeaderStat value={inProgress.length} label="In progress" />
            <HeaderStat value={`${sessionsDone}/${sessionsTotal}`} label="Sessions done" accent />
          </View>
        </InkHeader>
      }
      contentStyle={{marginTop: hero.length ? -HEADER_OVERLAP : 20, gap: 14, paddingHorizontal: 0}}>
      {hero.length ? (
        <FlatList
          horizontal
          data={hero}
          keyExtractor={(i: any) => String(i.course?._id)}
          showsHorizontalScrollIndicator={false}
          snapToInterval={HERO_W + 12}
          decelerationRate="fast"
          contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 8}}
          ItemSeparatorComponent={() => <View style={{width: 12}} />}
          renderItem={({item}) => (
            <ContinueCard item={item} onOpen={() => open(item)} onResume={() => resume(item)} />
          )}
        />
      ) : null}

      <View style={{paddingHorizontal: 16, gap: 14}}>
        <Card onPress={() => router.push('/screens/resources')} style={{padding: 14}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <IconTile icon={FolderOpen} tone="info" size={40} />
            <View style={{flex: 1}}>
              <T variant="label">Resources</T>
              <T variant="caption" style={{marginTop: 1}}>
                Files and documents from your team
              </T>
            </View>
            <ChevronRight size={18} color={palette.faint} />
          </View>
        </Card>

        <View style={{flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4}}>
          <SectionHeader title="All trainings" />
          <T variant="caption">
            {list.length} {list.length === 1 ? 'training' : 'trainings'}
          </T>
        </View>
        {list.map(item => (
          <CourseCard key={String(item.course?._id)} item={item} onPress={() => open(item)} />
        ))}
      </View>
    </Screen>
  );
}

const HeaderStat = ({value, label, accent}: {value: string | number; label: string; accent?: boolean}) => (
  <View style={{flex: 1, borderRadius: 16, padding: 12, backgroundColor: palette.inkSoft}}>
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={{fontFamily: fonts.extrabold, fontSize: 20, color: accent ? palette.highlight : '#fff'}}>
      {value}
    </Text>
    <Text numberOfLines={1} style={{fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted, marginTop: 2}}>
      {label}
    </Text>
  </View>
);

/** Continue card — tile + "CONTINUE" label, session, progress; neeche training kholne ki line */
const ContinueCard = ({item, onOpen, onResume}: {item: any; onOpen: () => void; onResume: () => void}) => {
  const t = item.course || {};
  const started = isStarted(item);
  const image = item.lastLessonThumbnail || t.coverImage || t.thumbnail;
  const percent = item.progressPercent || 0;
  return (
    <View style={{width: HERO_W, backgroundColor: palette.surface, borderRadius: 24, ...shadows.raised}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${started ? 'Continue' : 'Start'} ${(started && item.lastLessonTitle) || t.title}`}
        onPress={onResume}
        style={({pressed}) => ({flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, opacity: pressed ? 0.85 : 1})}>
        <CourseTile uri={image} title={t.title} size={84} play />
        <View style={{flex: 1, minWidth: 0}}>
          <T variant="overline" color={palette.primaryText}>
            {started ? 'Continue' : 'Start here'}
          </T>
          <T variant="label" numberOfLines={2} style={{fontSize: 15, fontFamily: fonts.extrabold, marginTop: 4, lineHeight: 20}}>
            {(started && item.lastLessonTitle) || t.title}
          </T>
          <T variant="caption" style={{marginTop: 3, fontFamily: fonts.medium}}>
            {item.completedLessons || 0} / {item.totalLessons || 0} sessions completed
          </T>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10}}>
            <ProgressBar percent={percent} />
            <T variant="caption" color={palette.text} style={{fontFamily: fonts.bold}}>
              {percent}%
            </T>
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${t.title}`}
        onPress={onOpen}
        style={({pressed}) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: 44,
          paddingHorizontal: 16,
          borderTopWidth: 1,
          borderTopColor: palette.line,
          opacity: pressed ? 0.7 : 1,
        })}>
        <T variant="caption" numberOfLines={1} style={{flex: 1}}>
          {t.title}
        </T>
        <T variant="caption" color={palette.primaryText} style={{fontFamily: fonts.bold}}>
          View training
        </T>
        <ChevronRight size={16} color={palette.primaryText} />
      </Pressable>
    </View>
  );
};

/** Training ka list card — tile, title, sessions · duration, progress, pill */
const CourseCard = ({item, onPress}: {item: any; onPress: () => void}) => {
  const t = item.course || {};
  const done = isDone(item);
  const started = isStarted(item);
  const percent = item.progressPercent || 0;
  const meta = [
    `${item.totalLessons || 0} ${item.totalLessons === 1 ? 'session' : 'sessions'}`,
    done ? 'Completed' : durationText(t.totalDurationSec),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card onPress={onPress} style={{padding: 12}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
        <CourseTile uri={t.thumbnail} title={t.title} size={76} />
        <View style={{flex: 1, minWidth: 0}}>
          <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 8}}>
            <T variant="label" numberOfLines={2} style={{flex: 1, fontSize: 15}}>
              {t.title}
            </T>
            {done ? <Pill label="Done" tone="success" /> : !started ? <Pill label="Not started" tone="info" /> : null}
          </View>
          <T variant="caption" numberOfLines={1} style={{marginTop: 3, fontFamily: fonts.medium}}>
            {meta}
          </T>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10}}>
            <ProgressBar percent={percent} done={done} />
            <T variant="caption" style={{fontSize: 11, fontFamily: fonts.bold, color: palette.body}}>
              {percent}%
            </T>
          </View>
        </View>
      </View>
    </Card>
  );
};

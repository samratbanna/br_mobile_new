import React from 'react';
import {Dimensions, FlatList, RefreshControl, ScrollView, TouchableOpacity} from 'react-native';
import {useRouter} from 'expo-router';
import {ChevronRight} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {ProgressBar, T, Tag, TrainingThumb} from '~/components/training/ui';
import {useSessionContext} from '~/providers/session/ctx';
import {useTrainings} from '~/services/training.service';
import {durationText} from '~/lib/training';
import EmptyScreen from '../screens/emptyScreen';

const SCREEN_W = Dimensions.get('screen').width;
const HERO_W = Math.min(SCREEN_W - 48, 420);
const GRID_GAP = 12;
const GRID_W = (SCREEN_W - 32 - GRID_GAP) / 2;

const isDone = (item: any) => (item.progressPercent || 0) >= 100;
const isStarted = (item: any) => item.completedLessons > 0 || !!item.lastLessonId;

/**
 * Trainings (purana Videos tab) — web ke student portal (/learn) jaisa:
 * upar "Continue learning" (jo trainings chal rahi hain), phir saari
 * trainings ka grid, har card pe progress aur Completed / Not started tag.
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

  if (isLoading) return <CommonLoader />;
  if (!size(data)) return <EmptyScreen title="No trainings yet" icon="noData" />;

  const list: any[] = data || [];
  const inProgress = list.filter(i => isStarted(i) && !isDone(i));
  const completed = list.filter(isDone).length;
  // Kuch shuru na kiya ho to pehli training "Start here" ban ke upar aaye
  const hero = inProgress.length ? inProgress : list.filter(i => !isDone(i)).slice(0, 1);
  const firstName = String(user?.name || '').trim().split(/\s+/)[0];

  return (
    <ScrollView
      style={{flex: 1, backgroundColor: 'white'}}
      contentContainerStyle={{paddingBottom: 32}}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>
      <Box className="px-4 pb-4 pt-5">
        <Text style={{fontSize: 26, fontWeight: '800', color: T.ink, letterSpacing: -0.5}}>
          {firstName ? `Hi, ${firstName}` : 'Your trainings'}
        </Text>
        <Box className="mt-3 flex-row">
          <Stat value={list.length} label="Trainings" />
          <Stat value={inProgress.length} label="In progress" />
          <Stat value={completed} label="Completed" tone="ok" />
        </Box>
      </Box>

      {hero.length ? (
        <Box style={{backgroundColor: T.band, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F0F1F2'}}>
          <Text className="px-4 pt-5" style={{fontSize: 19, fontWeight: '700', color: T.ink}}>
            {inProgress.length ? 'Continue learning' : 'Start here'}
          </Text>
          <Text className="px-4" style={{fontSize: 13, color: T.ink3, marginTop: 2}}>
            {inProgress.length ? 'Pick up where you left off' : 'Your first training is ready'}
          </Text>
          <FlatList
            horizontal
            data={hero}
            keyExtractor={(i: any) => String(i.course?._id)}
            showsHorizontalScrollIndicator={false}
            snapToInterval={HERO_W + 12}
            decelerationRate="fast"
            contentContainerStyle={{padding: 16, paddingBottom: 22}}
            ItemSeparatorComponent={() => <Box style={{width: 12}} />}
            renderItem={({item}) => (
              <ContinueCard item={item} onOpen={() => open(item)} onResume={() => resume(item)} />
            )}
          />
        </Box>
      ) : null}

      <Box className="px-4 pt-6">
        <Text style={{fontSize: 19, fontWeight: '700', color: T.ink}}>All trainings</Text>
        <Text style={{fontSize: 13, color: T.ink3, marginTop: 2}}>
          {list.length} {list.length === 1 ? 'training' : 'trainings'} from your team
        </Text>
        <Box className="mt-4 flex-row flex-wrap justify-between">
          {list.map(item => (
            <GridCard key={String(item.course?._id)} item={item} onPress={() => open(item)} />
          ))}
        </Box>
      </Box>
    </ScrollView>
  );
}

const Stat = ({value, label, tone}: {value: number; label: string; tone?: 'ok'}) => (
  <Box
    className="mr-2 flex-row items-center rounded-full px-3 py-1.5"
    style={{backgroundColor: tone === 'ok' ? T.okBg : T.panel}}>
    <Text style={{fontSize: 13, fontWeight: '700', color: tone === 'ok' ? T.okText : T.ink}}>{value}</Text>
    <Text style={{fontSize: 12.5, fontWeight: '500', color: tone === 'ok' ? T.okText : T.ink2, marginLeft: 5}}>
      {label}
    </Text>
  </Box>
);

/** Web ka ContinueLearning card — header, bada image + "CONTINUE" label, progress */
const ContinueCard = ({item, onOpen, onResume}: {item: any; onOpen: () => void; onResume: () => void}) => {
  const t = item.course || {};
  const started = isStarted(item);
  const image = item.lastLessonThumbnail || t.coverImage || t.thumbnail;
  return (
    <Box
      className="overflow-hidden bg-white"
      style={{width: HERO_W, borderRadius: 14, borderWidth: 1, borderColor: '#E4E6E8'}}>
      <TouchableOpacity onPress={onOpen} activeOpacity={0.7} className="flex-row items-center px-3 py-2.5">
        <TrainingThumb uri={t.thumbnail} title={t.title} width={52} height={30} radius={5} titleSize={7} />
        <Box className="ml-2.5 flex-1">
          <Text numberOfLines={1} style={{fontSize: 13.5, fontWeight: '700', color: T.ink}}>
            {t.title}
          </Text>
          <Text style={{fontSize: 11.5, color: T.ink3}}>
            {item.completedLessons || 0} / {item.totalLessons || 0} sessions completed
          </Text>
        </Box>
        <ChevronRight size={18} color={T.ink4} />
      </TouchableOpacity>

      <TouchableOpacity onPress={onResume} activeOpacity={0.85}>
        <TrainingThumb uri={image} title={t.title} width={HERO_W} height={(HERO_W * 9) / 16} radius={0} titleSize={20} />
        <Box
          className="absolute bottom-0 left-0 right-0 px-4 pb-3 pt-8"
          style={{backgroundColor: 'rgba(0,0,0,0.45)'}}>
          <Text style={{color: 'white', fontSize: 11, fontWeight: '700', letterSpacing: 1, opacity: 0.85}}>
            {started ? 'CONTINUE' : 'START HERE'}
          </Text>
          <Text numberOfLines={2} style={{color: 'white', fontSize: 16, fontWeight: '800', marginTop: 2}}>
            {(started && item.lastLessonTitle) || t.title}
          </Text>
        </Box>
      </TouchableOpacity>

      <Box className="flex-row items-center px-3 py-3">
        <ProgressBar percent={item.progressPercent || 0} />
        <Text style={{fontSize: 12, fontWeight: '700', color: T.ink, marginLeft: 10}}>
          {item.progressPercent || 0}%
        </Text>
      </Box>
    </Box>
  );
};

/** Grid ka chhota card (web wcard) */
const GridCard = ({item, onPress}: {item: any; onPress: () => void}) => {
  const t = item.course || {};
  const done = isDone(item);
  const started = isStarted(item);
  const meta = [
    `${item.totalLessons || 0} ${item.totalLessons === 1 ? 'session' : 'sessions'}`,
    durationText(t.totalDurationSec),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{width: GRID_W, marginBottom: 20}}>
      <Box>
        <TrainingThumb uri={t.thumbnail} title={t.title} width={GRID_W} height={(GRID_W * 9) / 16} titleSize={13} />
        {done || !started ? (
          <Box className="absolute left-2 top-2">
            <Tag label={done ? 'Completed' : 'Not started'} tone={done ? 'ok' : 'brand'} />
          </Box>
        ) : null}
      </Box>
      <Text numberOfLines={2} style={{fontSize: 14.5, fontWeight: '700', color: T.ink, marginTop: 8}}>
        {t.title}
      </Text>
      <Text numberOfLines={1} style={{fontSize: 11.5, color: T.ink3, marginTop: 2}}>
        {meta}
      </Text>
      <Box className="mt-2 flex-row items-center">
        <ProgressBar percent={item.progressPercent || 0} done={done} />
        <Text style={{fontSize: 11.5, fontWeight: '600', color: T.ink2, marginLeft: 6}}>
          {item.progressPercent || 0}%
        </Text>
      </Box>
    </TouchableOpacity>
  );
};

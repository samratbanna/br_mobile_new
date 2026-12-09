import React from 'react';
import {Dimensions, RefreshControl, TouchableOpacity} from 'react-native';
import {FlatList} from 'react-native-gesture-handler';
import {Image} from 'expo-image';
import {useRouter} from 'expo-router';
import {CheckCircle2, GraduationCap, PlayCircle} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {useTrainings} from '~/services/training.service';
import {durationText} from '~/lib/training';
import EmptyScreen from '../screens/emptyScreen';

const CARD_W = Dimensions.get('screen').width - 32;

/**
 * Trainings (purana Videos tab) — org ki saari trainings, staff ki apni
 * progress ke saath. Card → training page; "Continue" → aakhri session.
 */
export default function TrainingsScreen() {
  const router = useRouter();
  const {data, isLoading, refetch, isFetching} = useTrainings();

  const open = (item: any) =>
    router.push({pathname: '/screens/trainings/[id]', params: {id: item.course?._id}});
  const resume = (item: any) =>
    item.lastLessonId && item.progressPercent < 100
      ? router.push({
          pathname: '/screens/trainings/session',
          params: {trainingId: item.course?._id, lessonId: item.lastLessonId},
        })
      : open(item);

  if (isLoading) return <CommonLoader />;
  if (!size(data)) return <EmptyScreen title="No trainings yet" icon="noData" />;

  return (
    <Box className="flex-1 bg-background">
      <FlatList
        data={data}
        contentContainerStyle={{padding: 16, paddingBottom: 32}}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
        keyExtractor={(item: any) => String(item.course?._id)}
        renderItem={({item}: any) => {
          const t = item.course || {};
          const done = item.progressPercent >= 100;
          const started = item.completedLessons > 0 || !!item.lastLessonId;
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => open(item)}
              className="mb-4 overflow-hidden rounded-2xl border-[1px] border-border1 bg-white">
              {t.thumbnail ? (
                <Image source={{uri: t.thumbnail}} style={{width: CARD_W, height: (CARD_W * 9) / 16}} contentFit="cover" />
              ) : (
                <Box
                  className="items-center justify-center bg-main"
                  style={{width: CARD_W, height: (CARD_W * 9) / 16}}>
                  <GraduationCap size={48} color="white" strokeWidth={1.25} />
                </Box>
              )}
              {done && (
                <Box className="absolute left-3 top-3 flex-row items-center rounded-full bg-greennn px-2 py-1">
                  <CheckCircle2 size={14} color="white" />
                  <Text className="ml-1 font-semibold text-xs color-white">Completed</Text>
                </Box>
              )}
              <Box className="p-4">
                <Text className="font-semibold text-lg text-black" numberOfLines={2}>
                  {t.title}
                </Text>
                {t.subtitle ? (
                  <Text className="mt-0.5 text-sm text-graniteGray" numberOfLines={2}>
                    {t.subtitle}
                  </Text>
                ) : null}
                <Text className="mt-2 text-xs text-graniteGray">
                  {item.totalLessons || 0} {item.totalLessons === 1 ? 'session' : 'sessions'}
                  {durationText(t.totalDurationSec) ? `  ·  ${durationText(t.totalDurationSec)}` : ''}
                </Text>

                <Box className="mt-3 h-[6px] overflow-hidden rounded-full bg-border1">
                  <Box
                    className={done ? 'h-full bg-greennn' : 'h-full bg-main'}
                    style={{width: `${item.progressPercent || 0}%`}}
                  />
                </Box>
                <Box className="mt-1.5 flex-row justify-between">
                  <Text className="text-xs text-graniteGray">
                    {item.completedLessons || 0} / {item.totalLessons || 0} completed
                  </Text>
                  <Text className="font-semibold text-xs text-black">{item.progressPercent || 0}%</Text>
                </Box>
                {item.lastLessonTitle && !done ? (
                  <Text className="mt-2 text-xs text-graniteGray" numberOfLines={1}>
                    Last watched: {item.lastLessonTitle}
                  </Text>
                ) : null}

                <TouchableOpacity
                  onPress={() => resume(item)}
                  className={`mt-3 flex-row items-center justify-center rounded-full py-2.5 ${
                    done ? 'border-[1px] border-border2 bg-white' : 'bg-main'
                  }`}>
                  <PlayCircle size={18} color={done ? '#373737' : 'white'} />
                  <Text className={`ml-2 font-semibold ${done ? 'text-greyTxt' : 'color-white'}`}>
                    {!item.totalLessons ? 'Open' : done ? 'Watch again' : started ? 'Continue' : 'Start'}
                  </Text>
                </TouchableOpacity>
              </Box>
            </TouchableOpacity>
          );
        }}
      />
    </Box>
  );
}

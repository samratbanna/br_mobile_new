import React, {useMemo, useState} from 'react';
import {Dimensions, RefreshControl, ScrollView, TouchableOpacity} from 'react-native';
import {Image} from 'expo-image';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {CheckCircle2, ChevronRight, GraduationCap, PlayCircle} from 'lucide-react-native';
import {size} from 'lodash';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {CommonLoader} from '~/components/commonLoader';
import {ResourceList} from '~/components/training/ResourceList';
import {useTrainingCurriculum, useTrainingResources} from '~/services/training.service';
import {durationText, flattenSessions, htmlToText, sessionNumbers} from '~/lib/training';
import Header from '../header';
import EmptyScreen from '../emptyScreen';

const W = Dimensions.get('screen').width;

const SessionRow = ({lesson, label, onPress}: any) => {
  const done = !!lesson.progress?.isCompleted;
  return (
    <TouchableOpacity onPress={onPress} className="flex-row items-center border-b-[0.5px] border-border1 py-3">
      <Box className="h-[54px] w-[96px] items-center justify-center overflow-hidden rounded-lg bg-border1">
        {lesson.thumbnail ? (
          <Image source={{uri: lesson.thumbnail}} style={{height: 54, width: 96}} contentFit="cover" />
        ) : (
          <PlayCircle size={22} color="#616161" strokeWidth={1.5} />
        )}
      </Box>
      <Box className="ml-3 flex-1">
        <Text className="text-[11px] font-semibold uppercase text-graniteGray">{label}</Text>
        <Text className="font-medium text-base text-black" numberOfLines={2}>
          {lesson.title}
        </Text>
        {durationText(lesson.durationSec) ? (
          <Text className="text-xs text-graniteGray">{durationText(lesson.durationSec)}</Text>
        ) : null}
      </Box>
      {done ? (
        <CheckCircle2 size={22} color="#1BB458" />
      ) : (
        <ChevronRight size={20} color="#616161" strokeWidth={1.5} />
      )}
    </TouchableOpacity>
  );
};

/** Training ka page — web ke course page jaisa: parichay, Sessions, Resources */
export default function TrainingDetailScreen() {
  const router = useRouter();
  const {id} = useLocalSearchParams<{id: string}>();
  const {data, isLoading, refetch, isFetching, isError} = useTrainingCurriculum(id);
  const {data: resources} = useTrainingResources(id);
  const [tab, setTab] = useState<'sessions' | 'resources'>('sessions');

  const sessions = useMemo(() => flattenSessions(data), [data]);
  const numbers = useMemo(() => sessionNumbers(data?.sections, data?.lessons), [data]);
  const training = data?.course || {};
  const done = sessions.filter(l => l.progress?.isCompleted).length;
  const percent = sessions.length ? Math.round((done / sessions.length) * 100) : 0;
  const next = sessions.find(l => !l.progress?.isCompleted) || sessions[0];

  const openSession = (lesson: any) =>
    router.push({pathname: '/screens/trainings/session', params: {trainingId: id, lessonId: lesson._id}});

  if (isLoading) return <CommonLoader />;
  if (isError || !data)
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: 'white'}}>
        <Header title="Training" />
        <EmptyScreen title="Training not available" icon="noData" />
      </SafeAreaView>
    );

  const about = htmlToText(training.descriptionHtml);
  const cover = training.coverImage || training.thumbnail;

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}} edges={['top']}>
      <Header title={training.title || 'Training'} />
      <ScrollView
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
        contentContainerStyle={{paddingBottom: 40}}>
        {cover ? (
          <Image source={{uri: cover}} style={{width: W, height: (W * 9) / 16}} contentFit="cover" />
        ) : (
          <Box className="items-center justify-center bg-main" style={{width: W, height: (W * 9) / 16}}>
            <GraduationCap size={56} color="white" strokeWidth={1.25} />
          </Box>
        )}

        <Box className="p-4">
          <Text className="font-bold text-2xl text-black">{training.title}</Text>
          {training.subtitle ? <Text className="mt-1 text-sm text-graniteGray">{training.subtitle}</Text> : null}
          <Text className="mt-2 text-xs text-graniteGray">
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
            {durationText(training.totalDurationSec) ? `  ·  ${durationText(training.totalDurationSec)}` : ''}
          </Text>

          <Box className="mt-4 h-[6px] overflow-hidden rounded-full bg-border1">
            <Box className={percent >= 100 ? 'h-full bg-greennn' : 'h-full bg-main'} style={{width: `${percent}%`}} />
          </Box>
          <Text className="mt-1.5 text-xs text-graniteGray">
            {done} / {sessions.length} sessions completed · {percent}%
          </Text>

          {next ? (
            <TouchableOpacity
              onPress={() => openSession(next)}
              className="mt-4 flex-row items-center justify-center rounded-full bg-main py-3">
              <PlayCircle size={20} color="white" />
              <Text className="ml-2 font-semibold text-base color-white">
                {percent >= 100 ? 'Watch again' : done ? 'Continue training' : 'Start training'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {training.shortDescription ? (
            <Text className="mt-4 text-sm text-greyTxt">{training.shortDescription}</Text>
          ) : null}
          {about ? <Text className="mt-3 text-sm leading-5 text-greyTxt">{about}</Text> : null}
        </Box>

        <Box className="flex-row border-b-[1px] border-border1 px-4">
          {[
            {key: 'sessions', label: `Sessions (${sessions.length})`},
            ...(size(resources) ? [{key: 'resources', label: `Resources (${size(resources)})`}] : []),
          ].map((t: any) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              className={`mr-6 pb-2.5 ${tab === t.key ? 'border-b-[3px] border-main' : ''}`}>
              <Text className={`font-semibold ${tab === t.key ? 'text-black' : 'text-graniteGray'}`}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </Box>

        <Box className="px-4 pt-2">
          {tab === 'resources' && size(resources) ? (
            <Box className="pt-2">
              <ResourceList resources={resources} />
            </Box>
          ) : (
            <>
              {(data.sections || []).map((s: any) => {
                const list = s.lessons || [];
                if (!list.length) return null;
                const dn = list.filter((l: any) => l.progress?.isCompleted).length;
                return (
                  <Box key={s._id} className="mt-3">
                    <Box className="flex-row items-center justify-between">
                      <Text className="font-semibold text-base text-black">{s.title}</Text>
                      {!s.isIntro ? (
                        <Text className="text-xs text-graniteGray">
                          {dn} / {list.length} completed
                        </Text>
                      ) : null}
                    </Box>
                    {list.map((l: any) => (
                      <SessionRow
                        key={l._id}
                        lesson={l}
                        label={numbers.get(String(l._id))}
                        onPress={() => openSession(l)}
                      />
                    ))}
                  </Box>
                );
              })}
              {(data.lessons || []).map((l: any) => (
                <SessionRow
                  key={l._id}
                  lesson={l}
                  label={numbers.get(String(l._id))}
                  onPress={() => openSession(l)}
                />
              ))}
              {!sessions.length ? (
                <Text className="py-8 text-center text-graniteGray">Sessions are on their way</Text>
              ) : null}
            </>
          )}
        </Box>
      </ScrollView>
    </SafeAreaView>
  );
}

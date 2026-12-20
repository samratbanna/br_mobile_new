import React, {useMemo, useState} from 'react';
import {Dimensions, RefreshControl, ScrollView, TouchableOpacity} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {PlayCircle} from 'lucide-react-native';
import {size} from 'lodash';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {CommonLoader} from '~/components/commonLoader';
import {ResourceList} from '~/components/training/ResourceList';
import {useTrainingCurriculum, useTrainingResources} from '~/services/training.service';
import {durationText, flattenSessions, htmlToText, sessionNumbers} from '~/lib/training';
import {ProgressBar, SessionList, T, TrainingThumb} from '~/components/training/ui';
import Header from '../header';
import EmptyScreen from '../emptyScreen';

const W = Dimensions.get('screen').width;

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
        <TrainingThumb uri={cover} title={training.title} width={W} height={(W * 9) / 16} radius={0} titleSize={26} />

        <Box className="p-4">
          <Text style={{fontSize: 24, fontWeight: '800', color: T.ink, letterSpacing: -0.3}}>{training.title}</Text>
          {training.subtitle ? <Text style={{fontSize: 14, color: T.ink3, marginTop: 4}}>{training.subtitle}</Text> : null}
          <Text style={{fontSize: 12, color: T.ink3, marginTop: 8}}>
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
            {durationText(training.totalDurationSec) ? `  ·  ${durationText(training.totalDurationSec)}` : ''}
          </Text>


          {next ? (
            <TouchableOpacity
              onPress={() => openSession(next)}
              className="mt-4 flex-row items-center justify-center rounded-full bg-main"
              style={{height: 46}}>
              <PlayCircle size={20} color="white" />
              <Text className="ml-2 font-semibold text-base color-white">
                {percent >= 100 ? 'Watch again' : done ? 'Continue training' : 'Start training'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {training.shortDescription ? (
            <Text style={{fontSize: 14, lineHeight: 21, color: T.ink2, marginTop: 16}}>{training.shortDescription}</Text>
          ) : null}
          {about ? <Text style={{fontSize: 14, lineHeight: 21, color: T.ink2, marginTop: 10}}>{about}</Text> : null}
        </Box>

        {/* Web jaisi progress patti */}
        <Box className="px-4 py-4" style={{backgroundColor: T.panel, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T.line}}>
          <Box className="flex-row items-center">
            <ProgressBar percent={percent} done={percent >= 100} />
            <Text style={{fontSize: 12, fontWeight: '700', color: T.ink, marginLeft: 10}}>{percent}%</Text>
          </Box>
          <Text style={{fontSize: 12, fontWeight: '500', color: T.ink2, marginTop: 6}}>
            {done} / {sessions.length} sessions completed
          </Text>
        </Box>

        <Box className="flex-row px-4" style={{borderBottomWidth: 1, borderColor: T.line}}>
          {[
            {key: 'sessions', label: `Sessions (${sessions.length})`},
            ...(size(resources) ? [{key: 'resources', label: `Resources (${size(resources)})`}] : []),
          ].map((t: any) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              className={`mr-6 pb-3 pt-4 ${tab === t.key ? 'border-b-[4px] border-main' : ''}`}>
              <Text
                className={tab === t.key ? 'text-main' : ''}
                style={{fontSize: 15, fontWeight: '600', ...(tab === t.key ? {} : {color: T.ink, opacity: 0.6})}}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </Box>

        {tab === 'resources' && size(resources) ? (
          <Box className="px-4 pt-4">
            <ResourceList resources={resources} />
          </Box>
        ) : sessions.length ? (
          // Agla adhoora session highlight — wahi "Continue" se khulta hai
          <SessionList data={data} numbers={numbers} currentId={percent < 100 ? next?._id : undefined} onOpen={openSession} />
        ) : (
          <Text className="py-8 text-center" style={{color: T.ink3}}>
            Sessions are on their way
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

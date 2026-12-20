import React, {useMemo, useState} from 'react';
import {Dimensions, RefreshControl, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {GraduationCap, ListVideo, PlayCircle} from 'lucide-react-native';
import {size} from 'lodash';
import {CommonLoader} from '~/components/commonLoader';
import {Button, Card, EmptyState, InkHeader, Ring, Screen, Segmented, T} from '~/components/ds';
import {ResourceList} from '~/components/training/ResourceList';
import {SessionList, TrainingThumb} from '~/components/training/ui';
import {fonts, palette} from '~/lib/theme';
import {useTrainingCurriculum, useTrainingResources} from '~/services/training.service';
import {durationText, flattenSessions, htmlToText, sessionNumbers} from '~/lib/training';
import NetworkStatusBanner from '../networkStatus';

const W = Dimensions.get('screen').width - 32;

/** Training ka page — dark header me progress + Start/Continue, phir parichay, Sessions, Resources */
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

  if (isLoading)
    return (
      <Screen bottomInset={24} header={<InkHeader title="Training" onBack={() => router.back()} />}>
        <CommonLoader />
      </Screen>
    );
  if (isError || !data)
    return (
      <Screen
        scroll
        bottomInset={24}
        header={<InkHeader title="Training" onBack={() => router.back()} />}
        footer={<NetworkStatusBanner top={25} />}>
        <EmptyState icon={GraduationCap} title="Training not available" subtitle="Please try again in a little while." />
      </Screen>
    );

  const about = htmlToText(training.descriptionHtml);
  const cover = training.coverImage || training.thumbnail;
  const duration = durationText(training.totalDurationSec);
  const hasResources = !!size(resources);
  const showResources = tab === 'resources' && hasResources;

  return (
    <Screen
      scroll
      bottomInset={40}
      footer={<NetworkStatusBanner top={25} />}
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
      header={
        <InkHeader
          title={training.title || 'Training'}
          subtitle={`${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}${duration ? `  ·  ${duration}` : ''}`}
          onBack={() => router.back()}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18}}>
            <Ring value={percent / 100} size={68} stroke={7}>
              <T variant="label" color="#fff" style={{fontFamily: fonts.extrabold, fontSize: 15}}>
                {percent}%
              </T>
            </Ring>
            <View style={{flex: 1, minWidth: 0}}>
              <T variant="heading" color="#fff">
                {percent >= 100 ? 'Training complete' : done ? 'Keep going' : 'Ready to start'}
              </T>
              <T variant="caption" color={palette.inkMuted} style={{marginTop: 3, fontSize: 13}}>
                {done} / {sessions.length} sessions completed
              </T>
            </View>
          </View>
          {next ? (
            <Button
              variant="highlight"
              icon={PlayCircle}
              label={percent >= 100 ? 'Watch again' : done ? 'Continue training' : 'Start training'}
              onPress={() => openSession(next)}
              style={{marginTop: 18}}
            />
          ) : null}
        </InkHeader>
      }
      contentStyle={{marginTop: 16}}>
      <Card padded={false} style={{overflow: 'hidden'}}>
        <TrainingThumb uri={cover} title={training.title} width={W} height={(W * 9) / 16} radius={0} titleSize={24} />
        <View style={{padding: 18}}>
          <T variant="title" style={{fontSize: 21}}>
            {training.title}
          </T>
          {training.subtitle ? (
            <T variant="body" style={{marginTop: 4, color: palette.muted}}>
              {training.subtitle}
            </T>
          ) : null}
          {training.shortDescription ? (
            <T variant="body" style={{marginTop: 12}}>
              {training.shortDescription}
            </T>
          ) : null}
          {about ? (
            <T variant="body" style={{marginTop: 10}}>
              {about}
            </T>
          ) : null}
        </View>
      </Card>

      {hasResources ? (
        <Segmented
          options={[
            {label: `Sessions (${sessions.length})`, value: 'sessions'},
            {label: `Resources (${size(resources)})`, value: 'resources'},
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : (
        <T variant="heading" style={{paddingHorizontal: 4}}>
          Sessions ({sessions.length})
        </T>
      )}

      {showResources ? (
        <ResourceList resources={resources} />
      ) : sessions.length ? (
        // Agla adhoora session highlight — wahi "Continue" se khulta hai
        <SessionList data={data} numbers={numbers} currentId={percent < 100 ? next?._id : undefined} onOpen={openSession} />
      ) : (
        <Card>
          <EmptyState icon={ListVideo} title="Sessions are on their way" />
        </Card>
      )}
    </Screen>
  );
}

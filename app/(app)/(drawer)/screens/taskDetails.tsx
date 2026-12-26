import React from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import NetworkStatusBanner from '~/app/(app)/(drawer)/screens/networkStatus';
import {TaskDetail} from '~/components/taskDetail';
import {InkHeader} from '~/components/ds';
import {palette} from '~/lib/theme';

export default function TaskDetailScreen() {
  const router = useRouter();
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader title={'Task details'} onBack={() => router.back()} />
      <NetworkStatusBanner top={25} />
      <TaskDetail />
    </View>
  );
}

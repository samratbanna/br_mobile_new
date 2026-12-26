import React from 'react';
import {View} from 'react-native';
import {Redirect} from 'expo-router';
import TaskTabs from '~/components/taskTabs';
import {useTaskVisibility} from '~/hooks/useTaskVisibility';
import {palette} from '~/lib/theme';

export default function MyChild() {
  const {count} = useTaskVisibility();
  // Aakhri task hat gaya to tab bhi chhup jaata hai — khaali screen pe mat chhodo
  if (count === 0) return <Redirect href="/(app)/(drawer)/(tabs)" />;
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <TaskTabs />
    </View>
  );
}

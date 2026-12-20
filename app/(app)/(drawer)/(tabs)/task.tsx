import React from 'react';
import {View} from 'react-native';
import TaskTabs from '~/components/taskTabs';
import {palette} from '~/lib/theme';

export default function MyChild() {
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <TaskTabs />
    </View>
  );
}

import React from 'react';
import {View} from 'react-native';
import {CloudOff} from 'lucide-react-native';
import {EmptyState, InkHeader} from '~/components/ds';
import {BrandMark} from '~/components/auth/AuthKit';
import {palette} from '~/lib/theme';

export default function ErrorScreen() {
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader>
        <View style={{alignItems: 'center', paddingVertical: 12}}>
          <BrandMark size={56} />
        </View>
      </InkHeader>
      <View style={{flex: 1, justifyContent: 'center'}}>
        <EmptyState
          icon={CloudOff}
          title="Sorry about that!"
          subtitle="It's not you, it's us. We are having a trouble, please try again later."
          action="Try Again!"
        />
      </View>
    </View>
  );
}

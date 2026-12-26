import React from 'react';
import {ActivityIndicator, View} from 'react-native';
import {T} from '~/components/ds';
import {BrandMark} from '~/components/auth/AuthKit';
import {palette} from '~/lib/theme';

export default function LoadingScreen() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.ink,
        paddingHorizontal: 24,
        gap: 24,
      }}>
      <BrandMark size={72} />
      <ActivityIndicator size="large" color={palette.highlight} />
      <T style={{fontSize: 15, color: palette.inkMuted}}>Please wait while loading...</T>
    </View>
  );
}

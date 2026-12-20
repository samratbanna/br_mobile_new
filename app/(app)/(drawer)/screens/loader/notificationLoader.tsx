import React from 'react';
import {useWindowDimensions, View} from 'react-native';
import {BoxLoader} from './commonLoader';
import {palette, radius, shadows} from '~/lib/theme';

export const NotificationLoader = () => {
  const {width} = useWindowDimensions();

  return [1, 2].map(index => (
    <View key={index} style={{marginBottom: 8}}>
      <BoxLoader height={14} width={(width * 25) / 100} customStyle={{marginLeft: 4, marginBottom: 10}} />
      {[1, 2, 3].map(index => (
        <View
          key={index}
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 12,
            padding: 14,
            marginBottom: 10,
            borderRadius: radius.lg,
            backgroundColor: palette.surface,
            ...shadows.card,
          }}>
          <BoxLoader height={42} width={42} customStyle={{borderRadius: 14}} />
          <View style={{flex: 1}}>
            <BoxLoader height={16} width={(width * 45) / 100} customStyle={{marginBottom: 8}} />
            <BoxLoader height={12} width={(width * 60) / 100} customStyle={{marginBottom: 6}} />
            <BoxLoader height={10} width={60} />
          </View>
        </View>
      ))}
    </View>
  ));
};

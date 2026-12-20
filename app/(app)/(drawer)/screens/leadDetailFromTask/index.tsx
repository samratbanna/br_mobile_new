import React from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import NetworkStatusBanner from '../networkStatus';
import {LeadDetails} from '~/components/leads/leadDetailsFromId';

/** Lead detail opened from a task — same layout as the lead list detail. */
export default () => {
  const router = useRouter();
  return (
    <View style={{flex: 1}}>
      <LeadDetails onBack={() => router.back()} />
      <NetworkStatusBanner top={25} />
    </View>
  );
};

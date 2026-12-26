import React from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import NetworkStatusBanner from '../networkStatus';
import {LeadDetails} from '~/components/leads/leadDetails';

/** Lead detail — LeadDetails renders the dark profile header + back button. */
export default () => {
  const router = useRouter();
  return (
    <View style={{flex: 1}}>
      <LeadDetails onBack={() => router.back()} />
      <NetworkStatusBanner top={25} />
    </View>
  );
};

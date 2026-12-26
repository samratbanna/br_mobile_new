import React from 'react';
import {KeyboardAvoidingView, Platform} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {Card, InkHeader, Screen} from '~/components/ds';
import NetworkStatusBanner from '~/app/(app)/(drawer)/screens/networkStatus';
import PasswordDetails from './passwordDetails';

export default function ChangePassword() {
  const params = useLocalSearchParams();
  const router = useRouter();

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Screen
        scroll
        bottomInset={32}
        footer={<NetworkStatusBanner top={25} />}
        header={
          <InkHeader
            title="Change Password"
            subtitle="Enter details to change the password"
            onBack={() => router.back()}
            overlap={28}
          />
        }>
        <Card style={{marginTop: -28, padding: 20}}>
          <PasswordDetails type={params?.type} token={params?.token} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

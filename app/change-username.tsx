import React from 'react';
import {yupResolver} from '@hookform/resolvers/yup';
import {Controller, useForm} from 'react-hook-form';
import {KeyboardAvoidingView, Platform, View} from 'react-native';
import {RequestUsernameSchema} from '~/constants/RequestUnameSchema';
import {useLocalSearchParams, useRouter} from 'expo-router';
import { useGetOtpForForgetPassword } from '~/services';
import { showErrorToast, showSuccessToast } from '~/lib/Toast';
import {KeyRound, UserRound} from 'lucide-react-native';
import {Button, Card, IconTile, InkHeader, Screen, T} from '~/components/ds';
import NetworkStatusBanner from '~/app/(app)/(drawer)/screens/networkStatus';
import {AuthField} from '~/components/auth/AuthKit';

export default function ChangeUsername() {
  const params = useLocalSearchParams();
  const router= useRouter()

  const {
    control,
    handleSubmit,
    formState: {errors, isValid},
    getValues,
  } = useForm({
    resolver: yupResolver(RequestUsernameSchema),
    defaultValues: {
      username: '',
    },
    mode: 'all',
  });

  const {mutate: getOtp, isPending: Loading} = useGetOtpForForgetPassword({
    onSuccess: (data: any) => {
      if (data?.error) {
        showErrorToast(data.msg);
        return;
      }
      showSuccessToast('OTP SENT');
      router.push({
        pathname: '/change-password',
        params: {type: 'forget', token: data?.token},
      });
    },
    onError: error => {
      showErrorToast('FAILED TO SEND OTP');
    },
  });

  function handleForgetPassword() {
    let username = getValues('username');
    if (!username) {
      showErrorToast('Enter a valid Username to Change Password');
      return;
    }
    let payload: any = {username};
    getOtp(payload);
  }

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Screen
        scroll
        bottomInset={32}
        footer={<NetworkStatusBanner top={25} />}
        header={
          <InkHeader
            title={params?.type === 'password' ? 'Change Password' : 'New Username'}
            subtitle="We'll send an OTP to reset your password"
            onBack={() => router.back()}
            overlap={28}
          />
        }>
        <Card style={{marginTop: -28, padding: 20, gap: 18}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <IconTile icon={KeyRound} tone="info" size={44} />
            <T variant="heading" style={{flex: 1, lineHeight: 22}}>
              Enter Your Username to Change Password
            </T>
          </View>
          <Controller
            control={control}
            render={({field: {onChange, onBlur, value}}) => (
              <AuthField
                label="New Username"
                icon={UserRound}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="default"
                placeholder="Write your Username"
                returnKeyType="done"
                onSubmitEditing={() => isValid && handleForgetPassword()}
                error={(errors?.username?.message as string) || null}
              />
            )}
            name="username"
          />
          <Button
            label={params?.type === 'password' ? 'Forget Password' : 'Save Changes'}
            variant="ink"
            onPress={handleForgetPassword}
            disabled={!isValid}
            loading={Loading}
            style={{height: 56}}
          />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

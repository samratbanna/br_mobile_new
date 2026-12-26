import React from 'react';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {ArrowRight, Phone} from 'lucide-react-native';
import {RequestMobileNoSchema} from '~/constants/RequestMobileNoSchema';
import {useRouter} from 'expo-router';
import {useGetOtp} from '~/services';
import {
  showErrorToast,
  isOrgInactiveError,
  ORG_INACTIVE_MESSAGE,
} from '~/lib/Toast';
import Constants from 'expo-constants';
import {APP_CONFIG} from '~/lib/appConfig';
import {openUrl} from '~/constants/helper';
import {palette} from '~/lib/theme';
import {Button, Segmented} from '~/components/ds';
import {AuthField, AuthFooter, AuthLayout} from '~/components/auth/AuthKit';
interface ManifestExtra {
  appLogo: string;
}

export default function MobileLogin() {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm({
    resolver: yupResolver(RequestMobileNoSchema),
    mode: 'all',
  });

  const {appLogo} = (Constants.expoConfig?.extra ?? {}) as ManifestExtra;

  const {mutate, isPending} = useGetOtp({
    onSuccess: (data: any) => {
      if (data?.error) {
        showErrorToast(data?.msg);
      } else {
        router.push({
          pathname: '/otpScreen',
          params: {number: data?.contact, token: data?.token},
        });
      }
    },
    onError: (e: any) => {
      if (isOrgInactiveError(e?.message)) {
        showErrorToast(ORG_INACTIVE_MESSAGE);
      } else {
        showErrorToast('FAILED TO SEND OTP');
      }
    },
  });

  const getOtp = (data: any) => {
    let payload: any = {contact: data?.mobileNo};
    mutate(payload);
  };

  return (
    <AuthLayout
      headline="Enter your mobile number to get OTP"
      tagline={`We'll send a one-time code to verify it's you.`}
      logo={appLogo ? {uri: appLogo} : undefined}>
      <Segmented<'mobile' | 'username'>
        options={[
          {label: 'Mobile OTP', value: 'mobile'},
          {label: 'Username', value: 'username'},
        ]}
        value="mobile"
        onChange={v => {
          if (v === 'username') router.navigate('/login');
        }}
      />
      <Controller
        control={control}
        render={({field: {onChange, onBlur, value}}) => (
          <AuthField
            label="Mobile number"
            prefix="+91"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={10}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="number-pad"
            placeholder="98765 43210"
            right={<Phone size={20} color={palette.muted} />}
            error={(errors?.mobileNo?.message as string) || null}
          />
        )}
        name="mobileNo"
      />
      <Button
        label="Get OTP"
        variant="ink"
        icon={ArrowRight}
        loading={isPending}
        onPress={handleSubmit(getOtp)}
        style={{height: 56, flexDirection: 'row-reverse'}}
      />
      <AuthFooter
        onSupport={() => router.push('/support')}
        onPrivacy={APP_CONFIG.privacyPolicyUrl ? () => openUrl(APP_CONFIG.privacyPolicyUrl) : undefined}
      />
    </AuthLayout>
  );
}

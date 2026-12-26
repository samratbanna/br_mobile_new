import {useLocalSearchParams, useRouter} from 'expo-router';
import React, {useEffect, useState} from 'react';
import {Keyboard} from 'react-native';
import {LockKeyhole, UserRound} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {useLogin} from '~/services/auth.service';
import {useForm, Controller} from 'react-hook-form';
import {
  showErrorToast,
  showSuccessToast,
  isOrgInactiveError,
  ORG_INACTIVE_MESSAGE,
} from '~/lib/Toast';
import {yupResolver} from '@hookform/resolvers/yup';
import {RequestLoginSchema} from '~/constants/RequestLoginSchema';
import {getSecureValue} from '~/services/secure-store.service';
import Constants from 'expo-constants';
import {APP_CONFIG} from '~/lib/appConfig';
import {openUrl} from '~/constants/helper';
import {Button} from '~/components/ds';
import {AuthField, AuthFooter, AuthLayout, EyeToggle, TextLink} from '~/components/auth/AuthKit';
interface ManifestExtra {
  appLogo: string;
}

export default function LoginScreen() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const {isLoggedIn, loginComplete} = useSessionContext();
  const params = useLocalSearchParams();

  const {appLogo} = (Constants.expoConfig?.extra ?? {}) as ManifestExtra;

  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const {mutate, isPending} = useLogin({
    onSuccess: (data: any, variables: any) => {
      if (data?.error) {
        showErrorToast(data?.msg);
      } else {
        loginComplete({...data, ...variables});
        showSuccessToast('Login Successfully');
      }
    },
    onError: (e: any) => {
      if (isOrgInactiveError(e?.message)) {
        showErrorToast(ORG_INACTIVE_MESSAGE);
      } else {
        showErrorToast(e);
      }
    },
  });

  useEffect(() => {
    if (isLoggedIn) {
      router.navigate('/loading');
    }
  }, [isLoggedIn]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardHeight(40);
      },
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      },
    );
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  useEffect(() => {
    const loadStoredUsername = async () => {
      try {
        const storedUsername = (await getSecureValue('username')) || '';
        const storedPassword = (await getSecureValue('password')) || '';
        if (storedUsername) {
          setValue('username', storedUsername);
          setValue('password', storedPassword);
        }
      } catch (error) {
        console.error('Error retrieving stored username:', error);
      }
    };

    loadStoredUsername();
  }, []);

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: {errors},
  } = useForm({
    resolver: yupResolver(RequestLoginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
    mode: 'all',
  });

  const _login = () => {
    mutate({
      username: getValues('username'),
      password: getValues('password'),
    } as any);
  };

  function handleForgetPassword() {
    router.push({pathname: '/forgot-password', params: {username: getValues('username')}});
  }

  return (
    <AuthLayout
      headline="Welcome back"
      tagline={`Sign in to ${APP_CONFIG.name}`}
      logo={appLogo ? {uri: appLogo} : undefined}
      compactHero={!!keyboardHeight}>
      <Controller
        control={control}
        render={({field: {onChange, onBlur, value}}) => (
          <AuthField
            label="Username"
            icon={UserRound}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="default"
            placeholder="Enter username"
            returnKeyType="next"
            error={errors?.username ? 'Enter a valid username' : null}
          />
        )}
        name="username"
      />
      <Controller
        control={control}
        render={({field: {onChange, onBlur, value}}) => (
          <AuthField
            label="Password"
            labelRight={<TextLink label="Forgot password?" onPress={handleForgetPassword} />}
            icon={LockKeyhole}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="default"
            placeholder="Enter password"
            returnKeyType="done"
            onSubmitEditing={handleSubmit(_login)}
            right={<EyeToggle hidden={!showPassword} onPress={() => setShowPassword(v => !v)} />}
            error={errors?.password ? 'Enter a valid password' : null}
          />
        )}
        name="password"
      />

      <Button
        label="Login"
        variant="ink"
        loading={isPending}
        disabled={isPending}
        onPress={handleSubmit(_login)}
        style={{height: 56, marginTop: 4}}
      />

      <AuthFooter
        onSupport={() => router.push('/support')}
        onPrivacy={APP_CONFIG.privacyPolicyUrl ? () => openUrl(APP_CONFIG.privacyPolicyUrl) : undefined}
      />
    </AuthLayout>
  );
}

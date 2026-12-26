import React, {useEffect, useState} from 'react';
import {Keyboard, View} from 'react-native';
import {LockKeyhole, Phone} from 'lucide-react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {showErrorToast} from '~/lib/Toast';
import {useSessionContext} from '~/providers/session/ctx';
import {useLogin} from '~/services/auth.service';
import {APP_CONFIG} from '~/lib/appConfig';
import {openUrl} from '~/constants/helper';
import {Button, T} from '~/components/ds';
import {palette} from '~/lib/theme';
import {AuthField, AuthFooter, AuthLayout, EyeToggle, TextLink} from '~/components/auth/AuthKit';

export default function OnboardingScreen() {
  const {isLoggedIn, loginComplete} = useSessionContext();
  const [username, setUsername] = useState<string>('');
  const [password, setpassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const router = useRouter();
  const params = useLocalSearchParams<{username?: string}>();

  // Forgot password ke baad wapas aaye to username bhara hua
  useEffect(() => {
    if (params.username) {
      setUsername(params.username);
      setpassword('');
    }
  }, [params.username]);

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

  const {mutate, isPending} = useLogin({
    onSuccess: (data: any) => {
      if (data?.error) {
        showErrorToast(data?.message);
      } else {
        loginComplete(data);
      }
    },
    onError: (e: any) => {
      showErrorToast(e.message);
    },
  });

  function handleOnOtp() {
    if (!username || !password) {
      showErrorToast('username password is mendatory');
      return;
    }
    let payload: any = {username, password};
    mutate(payload);
  }

  return (
    <AuthLayout
      headline={APP_CONFIG.name}
      tagline={APP_CONFIG.companyName}
      compactHero={!!keyboardHeight}>
      <View style={{gap: 4}}>
        <T variant="title">Let's get started</T>
        <T style={{color: palette.muted}}>Sign in with your username and password.</T>
      </View>

      <AuthField
        label="Username"
        icon={Phone}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="phone-pad"
        maxLength={10}
        placeholder="Enter username"
        returnKeyType="next"
      />

      <AuthField
        label="Password"
        labelRight={
          <TextLink
            label="Forgot password?"
            onPress={() => router.push({pathname: '/forgot-password', params: {username}})}
          />
        }
        icon={LockKeyhole}
        value={password}
        secureTextEntry={!showPassword}
        onChangeText={v => setpassword(v)}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        autoComplete="password"
        placeholder="Enter password"
        returnKeyType="done"
        onSubmitEditing={handleOnOtp}
        right={<EyeToggle hidden={!showPassword} onPress={() => setShowPassword(v => !v)} />}
      />

      <Button label="Login" variant="ink" loading={isPending} onPress={handleOnOtp} style={{height: 56, marginTop: 4}} />

      <AuthFooter
        onSupport={() => router.push('/support')}
        onPrivacy={APP_CONFIG.privacyPolicyUrl ? () => openUrl(APP_CONFIG.privacyPolicyUrl) : undefined}
      />
    </AuthLayout>
  );
}

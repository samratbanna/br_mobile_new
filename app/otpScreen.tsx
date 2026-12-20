import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import OTPTextInput from 'react-native-otp-textinput';
import {useGetOtp, useVerifyOtp} from '~/services';
import {
  showErrorToast,
  showSuccessToast,
  isOrgInactiveError,
  ORG_INACTIVE_MESSAGE,
} from '~/lib/Toast';
import {useSessionContext} from '~/providers/session/ctx';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CircleHelp, Clock, Smartphone, RotateCw} from 'lucide-react-native';
import {fonts, palette, radius} from '~/lib/theme';
import {Button, InkHeader, T} from '~/components/ds';
import {FIELD_BG, TextLink} from '~/components/auth/AuthKit';

export default function OtpScreen() {
  const [otp, setOtp] = useState<string>('');
  const route: any = useLocalSearchParams();
  const [token, setToken] = useState<string>(route?.token);
  const [enableBtn, setEnableButton] = useState(false);
  const [resendButtonDisabledTime, setResendButtonDisabledTime] = useState(90);
  const {loginComplete} = useSessionContext();
  const inputRef = useRef<OTPTextInput>(null);
  const router: any = useRouter();
  const timerRef = useRef(null);
  let resendOtpTimerInterval: any;

  const {mutate, isPending} = useGetOtp({
    onSuccess: (data: any) => {
      setToken(data?.token);
      showSuccessToast('OTP SENT');
    },
    onError: (e: any) => {
      if (isOrgInactiveError(e?.message)) {
        showErrorToast(ORG_INACTIVE_MESSAGE);
      } else {
        showErrorToast('FAILED TO SEND OTP');
      }
    },
  });

  const {mutate: verify, isPending: verifyLoading} = useVerifyOtp({
    onSuccess: data => {
      loginComplete(data);
      showSuccessToast('Verified');
      router.navigate('/loading');
    },
    onError: (e: any) => {
      if (isOrgInactiveError(e?.message)) {
        showErrorToast(ORG_INACTIVE_MESSAGE);
      } else {
        showErrorToast('Verification failed');
      }
    },
  });

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [inputRef.current]);

  useEffect(() => {
    startResendOtpTimer();
    return () => {
      if (resendOtpTimerInterval) {
        clearInterval(resendOtpTimerInterval);
      }
    };
  }, []);

  useEffect(() => {
    startResendOtpTimer();
    return () => {
      if (resendOtpTimerInterval) {
        clearInterval(resendOtpTimerInterval);
      }
    };
  }, [resendButtonDisabledTime]);

  const startResendOtpTimer = () => {
    if (resendOtpTimerInterval) {
      clearInterval(resendOtpTimerInterval);
    }
    resendOtpTimerInterval = setInterval(() => {
      if (resendButtonDisabledTime <= 0) {
        clearInterval(resendOtpTimerInterval);
      } else {
        setResendButtonDisabledTime(resendButtonDisabledTime - 1);
      }
    }, 1000);
  };

  const handleVerify = () => {
    let payload: any = {
      otp_token: token,
      otp: otp,
    };
    verify(payload);
  };

  const setupOtp = (val: string) => {
    setOtp(val);
    if (val?.length === 6) {
      setEnableButton(true);
    } else {
      setEnableButton(false);
    }
  };

  function handleResend() {
    let payload: any = {contact: route?.number};
    mutate(payload);
  }
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  // 6 boxes + 5 gaps (8px) inside 24px side padding
  const boxWidth = Math.min(52, Math.floor((width - 48 - 5 * 8) / 6));
  // Library ka prop ViewStyle hai, par TextInput pe lagta hai — font bhi chalega
  const otpBoxStyle = {
    width: boxWidth,
    height: 60,
    margin: 0,
    borderWidth: 1.5,
    borderBottomWidth: 1.5,
    borderRadius: radius.md,
    backgroundColor: FIELD_BG,
    fontFamily: fonts.extrabold,
    fontSize: 24,
    color: palette.text,
  } as TextStyle as ViewStyle;
  const timeLeft = `${Math.floor(resendButtonDisabledTime / 60)
    .toString()
    .padStart(2, '0')}:${(resendButtonDisabledTime % 60)
    .toString()
    .padStart(2, '0')}`;

  return (
    <View style={{flex: 1, backgroundColor: palette.surface}}>
      <InkHeader
        compact
        title={route?.id === 'password' ? 'Reset Password' : 'Phone Verification'}
        onBack={() => router.back()}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Need help? Open support"
            onPress={() => router.navigate('/support')}
            style={({pressed}) => ({
              height: 44,
              paddingHorizontal: 14,
              borderRadius: 14,
              backgroundColor: palette.inkSoft,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              opacity: pressed ? 0.8 : 1,
            })}>
            <CircleHelp size={16} color="#fff" />
            <T variant="caption" color="#fff" style={{fontFamily: fonts.bold, fontSize: 13}}>
              Need Help?
            </T>
          </Pressable>
        }
      />
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
          }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 24,
              backgroundColor: palette.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Smartphone size={32} color={palette.primaryText} strokeWidth={1.8} />
          </View>
          <T variant="title" style={{marginTop: 20, fontSize: 28, lineHeight: 34}}>
            Verify your number
          </T>
          <T style={{marginTop: 8, fontSize: 15, lineHeight: 22, color: palette.muted}}>
            Enter the 6 digit pin to verify
            {route?.number ? (
              <>
                {' sent to '}
                <T style={{fontFamily: fonts.bold, fontSize: 15, color: palette.text}}>{route.number}</T>
              </>
            ) : null}
          </T>

          <OTPTextInput
            handleTextChange={val => setupOtp(val)}
            inputCount={6}
            keyboardType="numeric"
            containerStyle={{marginTop: 30, justifyContent: 'space-between'}}
            tintColor={palette.primary}
            offTintColor={palette.border}
            ref={inputRef}
            textInputStyle={otpBoxStyle}
            autoFocus={true}
          />

          {resendButtonDisabledTime > 0 ? (
            <View style={{marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Clock size={17} color={palette.primaryText} />
              <T style={{fontSize: 14, color: palette.muted}}>Didn't receive it? Retry in</T>
              <T style={{fontFamily: fonts.bold, fontSize: 14, color: palette.text}}>{timeLeft}</T>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={handleResend}
              disabled={isPending}
              style={{marginTop: 12, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8}}>
              {isPending ? (
                <ActivityIndicator color={palette.primaryText} />
              ) : (
                <>
                  <RotateCw size={17} color={palette.primaryText} />
                  <T style={{fontFamily: fonts.bold, fontSize: 14, color: palette.primaryText}}>Resend OTP</T>
                </>
              )}
            </Pressable>
          )}

          <Button
            label="Verify Now"
            variant="ink"
            onPress={handleVerify}
            disabled={!enableBtn}
            loading={verifyLoading}
            style={{height: 56, marginTop: 'auto'}}
          />
          <View style={{marginTop: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4}}>
            <T style={{fontSize: 13, color: palette.muted}}>Need help?</T>
            <TextLink label="Contact support" onPress={() => router.navigate('/support')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

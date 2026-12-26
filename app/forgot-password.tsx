import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Clock, KeyRound, LockKeyhole, LucideIcon, MailCheck, RotateCw, UserRound} from 'lucide-react-native';
import {showSuccessToast} from '~/lib/Toast';
import {fonts, palette, tones} from '~/lib/theme';
import {Button, InkHeader, Press, T} from '~/components/ds';
import {AuthField, AuthFooter, EyeToggle, OTP_LENGTH, OtpInput} from '~/components/auth/AuthKit';
import {
  useForgotPasswordOtp,
  useForgotPasswordReset,
  useForgotPasswordVerify,
} from '~/services/auth.service';

/** Backend ki limit (staff-password-reset.service) — dono jagah ek hi rakhein */
const MIN_PASSWORD = 6;

type Step = 'account' | 'code' | 'password';

const ICONS: Record<Step, LucideIcon> = {
  account: KeyRound,
  code: MailCheck,
  password: LockKeyhole,
};

const TITLES: Record<Step, string> = {
  account: 'Forgot your password?',
  code: 'Check your email',
  password: 'Set a new password',
};

const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Mobile / email → email pe OTP → naya password → wapas login (username bhara hua) */
export default function ForgotPassword() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{username?: string}>();

  const [step, setStep] = useState<Step>('account');
  const [error, setError] = useState('');
  const [identifier, setIdentifier] = useState(params.username ?? '');
  const [verificationToken, setVerificationToken] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Ghadi se ginte hain, tick se nahi — user email dekhne app se bahar jaata
  // hai aur tab timer ruk jaata hai
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => {
    if (resendAt <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= resendAt) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  const goTo = (next: Step, message = '') => {
    setStep(next);
    setError(message);
    setOtp('');
    setPassword('');
    setConfirm('');
  };

  const {mutate: requestOtp, isPending: sending} = useForgotPasswordOtp({
    onSuccess: data => {
      if (step === 'code') showSuccessToast('New code sent. The old one no longer works.');
      setVerificationToken(data.verificationToken);
      setSentTo(data.sentTo?.email ?? '');
      setNow(Date.now());
      setResendAt(Date.now() + (data.resendAfter ?? 45) * 1000);
      goTo('code');
    },
    onError: e => setError(e.message),
  });

  const {mutate: verifyOtp, isPending: verifying} = useForgotPasswordVerify({
    onSuccess: data => {
      setResetToken(data.resetToken);
      goTo('password');
    },
    onError: e => {
      setOtp('');
      setError(e.message);
    },
  });

  const {mutate: resetPassword, isPending: saving} = useForgotPasswordReset({
    onSuccess: data => {
      showSuccessToast('Password changed', 'Log in with your new password.');
      router.dismissTo({
        pathname: '/onboarding',
        params: {username: data.username ?? ''},
      });
    },
    onError: e => {
      // OTP ke baad 15 min nikal gaye — ticket khatam, shuru se
      if (e.code === 'RESET_EXPIRED') goTo('account', e.message);
      else setError(e.message);
    },
  });

  const busy = sending || verifying || saving;

  const sendCode = () => {
    if (busy) return;
    const id = identifier.trim();
    if (!id) {
      setError('Enter your mobile number or email.');
      return;
    }
    setError('');
    requestOtp({identifier: id});
  };

  const submitCode = (code: string) => {
    if (busy) return;
    setError('');
    verifyOtp({verificationToken, otp: code});
  };

  const savePassword = () => {
    if (busy) return;
    if (password.trim().length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setError('');
    resetPassword({resetToken, newPassword: password});
  };

  const goBack = () => {
    if (step === 'account') router.back();
    else if (!busy) goTo('account');
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'account') return false;
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [step, busy]);

  const StepIcon = ICONS[step];

  return (
    <View style={{flex: 1, backgroundColor: palette.surface}}>
      <InkHeader compact title="Reset password" onBack={goBack} />
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
            gap: 18,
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
            <StepIcon size={32} color={palette.primaryText} strokeWidth={1.8} />
          </View>
          <View style={{gap: 8, marginBottom: 6}}>
            <T variant="title" style={{fontSize: 28, lineHeight: 34}}>
              {TITLES[step]}
            </T>
            <T style={{fontSize: 15, lineHeight: 22, color: palette.muted}}>
              {step === 'account' ? (
                "Enter the mobile number or email on your account. We'll email you a 6-digit code."
              ) : step === 'code' ? (
                <>
                  {'Enter the 6-digit code sent to '}
                  <T style={{fontFamily: fonts.bold, fontSize: 15, color: palette.text}}>
                    {sentTo || 'your email'}
                  </T>
                  {". If you don't see it, check your spam folder."}
                </>
              ) : (
                `Use at least ${MIN_PASSWORD} characters.`
              )}
            </T>
          </View>

          {step === 'account' ? (
            <>
              <AuthField
                label="Mobile number or email"
                icon={UserRound}
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="Enter mobile number or email"
                returnKeyType="send"
                onSubmitEditing={sendCode}
                error={error}
              />
              <Button label="Send code" loading={sending} onPress={sendCode} style={{height: 56}} />
              <AuthFooter onSupport={() => router.push('/support')} />
            </>
          ) : null}

          {step === 'code' ? (
            <>
              <View style={{gap: 8}}>
                <OtpInput
                  value={otp}
                  onChange={code => {
                    if (!busy) setOtp(code);
                  }}
                  onComplete={submitCode}
                  invalid={!!error}
                />
                {error ? (
                  <T variant="caption" color={tones.danger.fg} style={{fontSize: 13}}>
                    {error}
                  </T>
                ) : null}
              </View>
              {resendIn > 0 ? (
                <View style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8}}>
                  <Clock size={17} color={palette.primaryText} />
                  <T style={{color: palette.muted}}>Didn't get it? Resend in</T>
                  <T style={{fontFamily: fonts.bold, color: palette.text}}>{formatSeconds(resendIn)}</T>
                </View>
              ) : (
                <Press
                  accessibilityRole="button"
                  onPress={sendCode}
                  disabled={busy}
                  style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8}}>
                  {sending ? (
                    <ActivityIndicator color={palette.primaryText} />
                  ) : (
                    <>
                      <RotateCw size={17} color={palette.primaryText} />
                      <T style={{fontFamily: fonts.bold, color: palette.primaryText}}>Resend code</T>
                    </>
                  )}
                </Press>
              )}
              <Button
                label="Verify"
                loading={verifying}
                disabled={otp.length !== OTP_LENGTH || sending}
                onPress={() => submitCode(otp)}
                style={{height: 56}}
              />
            </>
          ) : null}

          {step === 'password' ? (
            <>
              <AuthField
                label="New password"
                icon={LockKeyhole}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                textContentType="newPassword"
                autoComplete="new-password"
                placeholder="Enter new password"
                right={<EyeToggle hidden={!showPassword} onPress={() => setShowPassword(v => !v)} />}
              />
              <AuthField
                label="Confirm new password"
                icon={LockKeyhole}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                autoComplete="new-password"
                placeholder="Enter it again"
                returnKeyType="done"
                onSubmitEditing={savePassword}
                error={error}
              />
              <Button label="Change password" loading={saving} onPress={savePassword} style={{height: 56}} />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

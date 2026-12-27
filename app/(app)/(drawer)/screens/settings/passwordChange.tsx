import React, {useState} from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {KeyRound, LockKeyhole} from 'lucide-react-native';
import {showSuccessToast} from '~/lib/Toast';
import {palette, tones} from '~/lib/theme';
import {Button, InkHeader, T} from '~/components/ds';
import {KeyboardArea, KeyboardScrollView} from '~/components/ds/keyboard';
import {AUTH_KEEP_BELOW, AuthField, EyeToggle} from '~/components/auth/AuthKit';
import {useChangePassword} from '~/services/auth.service';

/** Same limit as the backend (portal.service changePassword) */
const MIN_PASSWORD = 8;

/** Account Settings → Change Password. The user stays logged in afterwards. */
export default function PasswordChange() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const {mutate: changePassword, isPending: saving} = useChangePassword({
    onSuccess: () => {
      showSuccessToast('Password changed', 'Use your new password the next time you log in.');
      router.back();
    },
    onError: e => setError(e.message),
  });

  const save = () => {
    if (saving) return;
    if (!current) {
      setError('Enter your current password.');
      return;
    }
    if (password.trim().length < MIN_PASSWORD) {
      setError(`The new password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password === current) {
      setError('The new password must be different from the current one.');
      return;
    }
    if (password !== confirm) {
      setError("The two new passwords don't match.");
      return;
    }
    setError('');
    changePassword({currentPassword: current, newPassword: password});
  };

  return (
    <View style={{flex: 1, backgroundColor: palette.surface}}>
      <InkHeader compact title="Change Password" onBack={() => router.back()} />
      <KeyboardArea>
        <KeyboardScrollView
          keepBelow={AUTH_KEEP_BELOW}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
            gap: 18,
          }}>
          <AuthField
            label="Current password"
            icon={KeyRound}
            value={current}
            onChangeText={setCurrent}
            secureTextEntry={!showCurrent}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="password"
            autoComplete="current-password"
            placeholder="Enter current password"
            right={<EyeToggle hidden={!showCurrent} onPress={() => setShowCurrent(v => !v)} />}
          />
          <AuthField
            label="New password"
            icon={LockKeyhole}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            autoComplete="new-password"
            placeholder={`At least ${MIN_PASSWORD} characters`}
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
            onSubmitEditing={save}
          />
          {error ? (
            <T accessibilityRole="alert" variant="caption" color={tones.danger.fg} style={{fontSize: 13}}>
              {error}
            </T>
          ) : null}
          <Button label="Change password" loading={saving} onPress={save} style={{height: 56}} />
        </KeyboardScrollView>
      </KeyboardArea>
    </View>
  );
}

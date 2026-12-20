import React, {useState} from 'react';
import {View} from 'react-native';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {RequestPasswordSchema} from '~/constants/RequestPasswordSchema';
import {useRouter} from 'expo-router';
import {LockKeyhole, MessageSquareText} from 'lucide-react-native';
import {Button} from '~/components/ds';
import {AuthField, EyeToggle} from '~/components/auth/AuthKit';

export default function PasswordDetails({modal, type, token, onClose}: any) {
  const [showNewPassword, setShowNewPassword] = useState(true);
  const [showConfirmPassword, setShowConfirmPassword] = useState(true);
  const router = useRouter();

  const {
    control,
    handleSubmit,
    getValues,
    formState: {errors, isValid},
  } = useForm({
    resolver: yupResolver(RequestPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
      otp: '',
    },
    mode: 'all',
  });

  const changePassword = (data: any) => {
    let payload: any = {
      otp: data?.otp,
      otp_token: token,
      new_password: data?.newPassword,
    };

    // verify(payload);
  };

  const defaultChangePassword = (data: any) => {
    let payload: any = {
      new_password: data?.newPassword,
    };
    // changeDefaultPass(payload);
  };

  return (
    <View style={{gap: 18}}>
      {type == 'forget' ? (
        <Controller
          control={control}
          render={({field: {onChange, onBlur, value}}) => (
            <AuthField
              label="Enter OTP"
              icon={MessageSquareText}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="default"
              placeholder="Enter OTP"
              maxLength={6}
              error={(errors?.otp?.message as string) || null}
            />
          )}
          name="otp"
        />
      ) : null}
      <Controller
        control={control}
        render={({field: {onChange, onBlur, value}}) => (
          <AuthField
            label="New Password"
            icon={LockKeyhole}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="default"
            placeholder="New Password"
            secureTextEntry={showNewPassword}
            right={<EyeToggle hidden={showNewPassword} onPress={() => setShowNewPassword(!showNewPassword)} />}
            error={(errors?.newPassword?.message as string) || null}
          />
        )}
        name="newPassword"
      />
      <Controller
        control={control}
        render={({field: {onChange, onBlur, value}}) => (
          <AuthField
            label="Confirm New Password"
            icon={LockKeyhole}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={showConfirmPassword}
            keyboardType="default"
            placeholder="Confirm New Password"
            right={
              <EyeToggle hidden={showConfirmPassword} onPress={() => setShowConfirmPassword(!showConfirmPassword)} />
            }
            error={(errors?.confirmPassword?.message as string) || null}
          />
        )}
        name="confirmPassword"
      />
      {modal ? (
        <Button
          label="Change Password"
          variant="ink"
          onPress={handleSubmit(defaultChangePassword)}
          disabled={!isValid}
          style={{height: 56, marginTop: 6}}
        />
      ) : (
        <Button
          label="Change Password"
          variant="ink"
          onPress={handleSubmit(changePassword)}
          style={{height: 56, marginTop: 10}}
        />
      )}
    </View>
  );
}

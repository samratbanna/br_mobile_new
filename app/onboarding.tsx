import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import {Box} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {Eye, EyeOff} from 'lucide-react-native';
import {Icon} from '~/components/navigation/TabBarIcon';
import {useRouter} from 'expo-router';
import {showErrorToast} from '~/lib/Toast';
import {useSessionContext} from '~/providers/session/ctx';
import {Platform} from 'react-native';
import {useLogin} from '~/services/auth.service';
import {APP_CONFIG} from '~/lib/appConfig';

export default function OnboardingScreen() {
  const {isLoggedIn, loginComplete} = useSessionContext();
  const windowWidth = Dimensions.get('window').width;
  const [username, setUsername] = useState<string>('');
  const [password, setpassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const router = useRouter();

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
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1, backgroundColor: 'white'}}
      >
      <Box className="flex-1 bg-white">
        <Box className="flex-1 bg-white">
          <Box className="flex-1 bg-white">
            {/* Ek hi intro screen — pehle 2 slides ka carousel tha */}
            <Icon
              icon="intro1"
              style={{width: windowWidth, height: keyboardHeight ? '100%' : '85%'}}
              imgMode="contain"
            />
            {!keyboardHeight ? (
              <Box className="mx-3">
                <Text className="w-[90%] text-2xl font-extrabold">
                  {APP_CONFIG.name}
                </Text>
                <Text className="mt-2 font-normal text-lg">
                  {APP_CONFIG.companyName}
                </Text>
              </Box>
            ) : null}
          </Box>
          <Box className="mx-3 mb-10 bg-white p-2">
            <>
              <Text className="font-medium text-xl">Let's get started</Text>
              <Text className="text-md mt-3 font-normal">Username</Text>
              <Box className="mt-1 flex-row items-center justify-between rounded-md border-[1px] border-border2 bg-white px-4 py-2">
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  className="w-[90%] py-1 font-normal"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder="Enter Username... "
                  placeholderTextColor={'#646464'}
                  style={{fontFamily: 'Poppins', fontSize: 16, color: '#1F1F1F'}}
                />
                <Icon
                  icon="phone"
                  size={20}
                  imgMode="contain"
                  color="#4E5058"
                />
              </Box>
              <Text className="text-md mt-3 font-normal">Password</Text>
              <Box className="mt-1 flex-row items-center justify-between rounded-md border-[1px] border-border2 bg-white px-4 py-2">
                <TextInput
                  value={password}
                  secureTextEntry={!showPassword}
                  onChangeText={v => setpassword(v)}
                  className="w-[90%] py-1 font-normal"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  autoComplete="password"
                  placeholder="Enter Password... "
                  placeholderTextColor={'#646464'}
                  // Color na ho to kuch phones pe text / dots safed (dikhte nahi)
                  style={{fontFamily: 'Poppins', fontSize: 16, color: '#1F1F1F'}}
                />
                <TouchableOpacity
                  hitSlop={10}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  onPress={() => setShowPassword(v => !v)}>
                  {showPassword ? (
                    <EyeOff size={20} color="#4E5058" />
                  ) : (
                    <Eye size={20} color="#4E5058" />
                  )}
                </TouchableOpacity>
              </Box>
              <TouchableOpacity
                className="mt-4 flex-row items-center justify-center rounded-xl bg-main py-3"
                onPress={handleOnOtp}>
                {isPending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Text className="mr-4 font-semibold text-lg text-white">
                      Login
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          </Box>
        </Box>
      </Box>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

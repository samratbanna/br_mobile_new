import {Redirect} from 'expo-router';
import React, {useMemo, useState} from 'react';
import {Drawer} from 'expo-router/drawer';
import {DrawerContentScrollView} from 'expo-router/build/react-navigation/drawer';
import {Dimensions, TouchableOpacity} from 'react-native';
import {useRouter} from 'expo-router';
import {Box, VStack} from '~/components/ui/box';
import {Text} from '~/components/ui/text';
import {Icon} from '~/components/navigation/TabBarIcon';
import {useSessionContext} from '~/providers/session/ctx';
import {openUrl} from '~/constants/helper';
import {APP_CONFIG} from '~/lib/appConfig';
import {useReferralMe} from '~/services/referral.service';
import {WatchQueueRunner} from '~/components/training/WatchQueueRunner';
import {
  Check,
  CircleUserRound,
  Gift,
  LayoutGrid,
  LogOut,
  User2Icon,
  UserRound,
} from 'lucide-react-native';

export default function TabLayout() {
  const {isLoggedIn, isAppReady} = useSessionContext();

  if (!isLoggedIn) {
    return <Redirect href="/onboarding" />;
  }
  return isAppReady ? (
    <>
      <WatchQueueRunner />
      <MainDrawer />
    </>
  ) : (
    <Redirect href="/loading" />
  );
}

function CustomDrawerContent(props: any) {
  const [show, setShow] = useState(false);
  const router = useRouter();
  const {user, logout, sessions, activeSession} = useSessionContext();
  // Refer & Earn — org pe Revenue Share on + staff referral ho tabhi
  const referral = useReferralMe(!!user?._id);

  const currentSession = useMemo(() => {
    if (activeSession) {
      let session = sessions?.find((s: any) => s.key == activeSession);
      return session;
    }
    return null;
  }, [activeSession]);

  const handleCurrentSession = (child: any) => {
    setShow(false);
  };

  function handleOnClick(type: string) {
    switch (type) {
      case 'appSetting': {
        router.navigate('/(app)/(drawer)/(tabs)/profile');
        return;
      }
      case 'home': {
        router.navigate('/(app)/(drawer)/(tabs)/');
        return;
      }
      case 'referral': {
        router.navigate('/screens/referral');
        return;
      }
    }
  }

  return (
    <DrawerContentScrollView {...props} className="bg-white">
      <Box className="mt-[-10] h-24"></Box>
      <VStack className="mt-[-50px]">
        <Icon
          icon="logo"
          style={{
            height: 200,
            width: (Dimensions.get('screen').width * 80) / 100,
          }}
          imgMode="center"
        />
        <Box className="mt-[32] h-[82px] w-[82px] items-center justify-center overflow-hidden rounded-full border-[-.5px] border-border1 bg-white">
          <CircleUserRound size={50} strokeWidth={1} />
        </Box>
        <Text className="font-cBold mt-1 text-xl capitalize">{user?.name}</Text>
      </VStack>
      <>
        <Box className="m-3 mt-6">
          <VStack className="mt-2 items-start gap-4 bg-background p-4">
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => handleOnClick('home')}>
              <LayoutGrid size={17} color="#646464" />
              <Text className="ml-[6px] text-sm">Home</Text>
            </TouchableOpacity>
            {referral.data?.enabled ? (
              <TouchableOpacity
                className="flex-row items-center"
                onPress={() => handleOnClick('referral')}>
                <Gift size={17} color="#646464" />
                <Text className="ml-[6px] text-sm">Refer & Earn</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => handleOnClick('appSetting')}>
              <UserRound size={16} />
              <Text className="ml-[6px] text-sm">Account</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => openUrl(APP_CONFIG.privacyPolicyUrl)}>
              <Icon icon="drawerPrivacyIcon" imgMode="contain" size={16} />
              <Text className="ml-[6px] text-sm">Privacy Policy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => logout()}>
              <LogOut size={16} color="#B21717" />
              <Text className="ml-[6px] text-sm color-[#B21717]">Logout</Text>
            </TouchableOpacity>
          </VStack>
        </Box>
      </>
    </DrawerContentScrollView>
  );
}

export function MainDrawer() {
  return (
    <Drawer
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        drawerStyle: {
          width: '76%',
        },
        headerShown: false,
        // Redesign: hamburger hata diya (Profile avatar se khulta hai), isliye
        // drawer galti se swipe se na khule
        swipeEnabled: false,
      }}></Drawer>
  );
}

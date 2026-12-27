import React, {useEffect, useState} from 'react';
import {Pressable, RefreshControl, View} from 'react-native';
import {useFocusEffect, useRouter} from 'expo-router';
import {useQueryClient} from '@tanstack/react-query';
import {Bell} from 'lucide-react-native';
import {
  DashboardHero,
  DashboardStatsCard,
  Period,
  QuickActions,
  TeamPipelineCard,
  useDashboardStats,
} from '~/components/dashboard';
import {ReferralHomeCard} from '~/components/referral/ReferralHomeCard';
import {Avatar, GlassButton, InkHeader, Screen, T} from '~/components/ds';
import {useFirebase} from '~/firbase';
import {useNotificationNavigation} from '~/hooks/useNotificationNavigation';
import {useTaskVisibility} from '~/hooks/useTaskVisibility';
import {palette} from '~/lib/theme';
import {useSessionContext} from '~/providers/session/ctx';
import {updateFcmToken} from '~/services/auth.service';

const greetingFor = (hour: number) =>
  hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {user} = useSessionContext();
  const [period, setPeriod] = useState<Period>('total');
  const [refreshing, setRefreshing] = useState(false);
  const {stats, team} = useDashboardStats();
  const {refresh: refreshTaskCount} = useTaskVisibility();

  // Home pe aate hi count naya — naya task mile to Tasks tab dikhne lage
  useFocusEffect(refreshTaskCount);

  const {mutate} = updateFcmToken({onSuccess: () => {}, onError: () => {}});
  const [fcmToken]: any = useFirebase();

  useNotificationNavigation();

  useEffect(() => {
    if (fcmToken && user?._id) mutate({id: user._id, fcmToken});
  }, [fcmToken, user?._id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <Screen
      scroll
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      header={
        <InkHeader overlap={62}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.navigate('/(app)/(drawer)/(tabs)/profile')}>
              <Avatar name={user?.name} size={46} tone="success" />
            </Pressable>
            <View style={{flex: 1, minWidth: 0}}>
              <T variant="caption" color={palette.inkMuted} style={{fontSize: 13}}>
                {greetingFor(new Date().getHours())}
              </T>
              <T variant="heading" color="#fff" numberOfLines={1} style={{fontSize: 18, textTransform: 'capitalize'}}>
                {user?.name}
              </T>
            </View>
            <GlassButton
              icon={Bell}
              label="Notifications"
              onPress={() => router.push({pathname: '/screens/notification/notification'})}
            />
          </View>
          <DashboardHero period={period} onPeriod={setPeriod} stats={stats} />
        </InkHeader>
      }
      contentStyle={{marginTop: -62, gap: 20}}>
      <DashboardStatsCard stats={stats} period={period} />
      <QuickActions />
      <TeamPipelineCard team={team} onSeeAll={() => router.navigate('/(app)/(drawer)/(tabs)/leads')} />
      {/* Refer & Earn — sirf referral partner ko dikhta hai */}
      <ReferralHomeCard />
    </Screen>
  );
}

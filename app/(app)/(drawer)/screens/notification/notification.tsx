import React, {useMemo} from 'react';
import {useRouter} from 'expo-router';
import {ActivityIndicator, Pressable, View} from 'react-native';
import {FlatList} from 'react-native-gesture-handler';
import moment from 'moment';
import {Bell, ClipboardList, GraduationCap, UsersRound, Wallet} from 'lucide-react-native';
import NetworkStatusBanner from '../networkStatus';
import {
  getAllNotifications,
  Notification,
} from '~/services/notification.service';
import {useSessionContext} from '~/providers/session/ctx';
import {useOpenNotification} from '~/hooks/useNotificationNavigation';
import {useTaskVisibility} from '~/hooks/useTaskVisibility';
import {NotificationLoader} from '../loader/notificationLoader';
import {getTimeDifference} from '~/lib/constants';
import {Press, EmptyState, IconTile, InkHeader, T} from '~/components/ds';
import {fonts, palette, radius, shadows} from '~/lib/theme';

const isRecent = (createdAt?: string) => moment().diff(moment(createdAt), 'hours') < 24;

type Row =
  | {kind: 'group'; key: string; label: string}
  | {kind: 'item'; key: string; notification: Notification; recent: boolean};

export default function NotificationScreen() {
  const router = useRouter();
  const {user} = useSessionContext();
  const {showTasks} = useTaskVisibility();

  const {data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage} =
    getAllNotifications({limit: 10, staffId: user?._id});

  const allNotification: Notification[] = useMemo(
    () => (data as any)?.pages.flatMap((page: any) => page.docs) || [],
    [data],
  );

  // Split into "New" (last 24h) and "Earlier" without changing the order
  const rows: Row[] = useMemo(() => {
    const recent = allNotification.filter(n => isRecent(n?.createdAt));
    const older = allNotification.filter(n => !isRecent(n?.createdAt));
    const out: Row[] = [];
    if (recent.length) {
      out.push({kind: 'group', key: 'g-new', label: `New · ${recent.length}`});
      recent.forEach(n => out.push({kind: 'item', key: n._id, notification: n, recent: true}));
    }
    if (older.length) {
      out.push({kind: 'group', key: 'g-old', label: 'Earlier'});
      older.forEach(n => out.push({kind: 'item', key: n._id, notification: n, recent: false}));
    }
    return out;
  }, [allNotification]);

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <InkHeader title={'Notifications'} onBack={() => router.back()} />
      <NetworkStatusBanner top={25} />
      {isLoading ? (
        <View style={{paddingHorizontal: 16, paddingTop: 16}}>
          <NotificationLoader />
        </View>
      ) : (
        <FlatList
          data={rows}
          renderItem={({item}) =>
            item.kind === 'group' ? (
              <T variant="overline" style={{marginTop: 8, marginBottom: 2, marginLeft: 4}}>
                {item.label}
              </T>
            ) : (
              <RenderItems notification={item.notification} recent={item.recent} />
            )
          }
          keyExtractor={item => item.key}
          onEndReached={handleLoadMore}
          contentContainerStyle={{padding: 16, paddingBottom: 40, gap: 10}}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={() => (
            <EmptyState
              icon={Bell}
              title="No notifications"
              subtitle={`Updates about your ${showTasks ? 'tasks and leads' : 'leads'} will appear here.`}
            />
          )}
          ListFooterComponent={
            isFetchingNextPage ? <ActivityIndicator color={palette.primary} /> : null
          }
        />
      )}
    </View>
  );
}

// render Notification
const RenderItems: React.FC<{
  notification: Notification;
  recent?: boolean;
}> = ({notification, recent}) => {
  const router = useRouter();
  const {setTask} = useSessionContext();
  const openNotification = useOpenNotification();
  const n: any = notification;

  const _onNotification = () => {
    if (notification?.taskId) {
      setTask(notification?.taskId);
      router.push(`/(app)/(drawer)/screens/taskDetails`);
    } else if (notification?.leadId || notification?.trainingId || notification?.screen) {
      openNotification({
        leadId: notification.leadId,
        trainingId: notification.trainingId,
        screen: notification.screen,
      });
    }
  };
  const title = n?.notificationTemplateId?.title
    ? n?.notificationTemplateId?.title
    : notification?.title;
  const description = n?.notificationTemplateId?.description
    ? n?.notificationTemplateId?.description
    : notification?.description;
  const isTask = !!notification?.taskId;
  const icon = isTask
    ? ClipboardList
    : notification?.trainingId
      ? GraduationCap
      : notification?.screen === 'leads'
        ? UsersRound
        : notification?.screen
          ? Wallet
          : Bell;

  return (
    <Press
      key={notification?._id}
      accessibilityRole="button"
      onPress={_onNotification}
      style={({pressed}) => [
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          padding: 14,
          borderRadius: radius.lg,
          opacity: pressed ? 0.85 : 1,
        },
        recent
          ? {backgroundColor: palette.surface, ...shadows.card}
          : {backgroundColor: palette.field},
      ]}>
      <IconTile
        icon={icon}
        tone={recent ? (isTask ? 'info' : 'success') : 'neutral'}
        size={42}
      />
      <View style={{flex: 1, minWidth: 0}}>
        <T
          variant="label"
          numberOfLines={2}
          color={recent ? palette.text : palette.body}
          style={{textTransform: 'capitalize'}}>
          {title}
        </T>
        {description ? (
          <T
            variant="caption"
            numberOfLines={2}
            style={{marginTop: 3, fontFamily: fonts.medium, lineHeight: 17}}>
            {description}
          </T>
        ) : null}
        <T variant="caption" style={{marginTop: 6, fontSize: 11, color: palette.faint}}>
          {getTimeDifference(notification?.createdAt, true)}
        </T>
      </View>
      {recent ? (
        <View
          accessibilityLabel="New"
          style={{width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: palette.primary}}
        />
      ) : null}
    </Press>
  );
};

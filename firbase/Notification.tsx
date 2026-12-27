import {Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import {APP_CONFIG} from '~/lib/appConfig';

/** The backend sends to this channel (BUSINESS_PUSH_CHANNEL in push-credential.rules.ts). Keep both in sync. */
export const NOTIFICATION_CHANNEL_ID = 'general';

/** Marks a notification this app showed itself, so its tap is handled here and not by Firebase */
export const SHOWN_BY_APP = 'shownByApp';

Notifications.setNotificationHandler({
  handleNotification: async notification => {
    // While the app is open, showMessage() shows every push. Hiding the
    // original one keeps iOS from showing the same notification twice.
    const show = (notification.request.trigger as any)?.type !== 'push';
    return {
      shouldPlaySound: show,
      shouldSetBadge: show,
      shouldShowBanner: show,
      shouldShowList: show,
    };
  },
});

/** Android shows a pop-up only on a high importance channel, and the channel must exist first */
export const registerNotificationChannel = async () => {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
    name: 'Notifications',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: APP_CONFIG.colors.primary,
  });
};

/** Show a Firebase message as a normal notification */
export const showMessage = async (message: any) => {
  const data = message?.data ?? {};
  const title = message?.notification?.title || data.title || data.subject;
  if (!title) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body: message?.notification?.body || data.body || '',
      data: {...data, [SHOWN_BY_APP]: '1'},
      sound: 'default',
    },
    trigger: Platform.OS === 'android' ? {channelId: NOTIFICATION_CHANNEL_ID} : null,
  });
};

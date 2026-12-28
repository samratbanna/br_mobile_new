import {useCallback, useEffect} from 'react';
import {useRouter} from 'expo-router';
import * as Notifications from 'expo-notifications';
import messaging from '@react-native-firebase/messaging';
import {SHOWN_BY_APP} from '~/firbase/Notification';
import {useSessionContext} from '~/providers/session/ctx';
import {fetchLead} from '~/services/lead.service';
import {fetchTask} from '~/services/task.service';

/** Screens the backend can name in a notification */
const SCREENS = {
  wallet: '/(app)/(drawer)/screens/referral/wallet',
  bank: '/(app)/(drawer)/screens/referral/bank',
  leads: '/(app)/(drawer)/(tabs)/leads',
} as const;

interface NotificationTarget {
  taskId?: string;
  leadId?: string;
  trainingId?: string;
  screen?: string;
}

/** Opens the task, lead, training or screen a notification is about. Without one, the notifications list. */
export const useOpenNotification = () => {
  const router = useRouter();
  const {setTask, setLead} = useSessionContext();

  return useCallback(
    async ({taskId, leadId, trainingId, screen}: NotificationTarget) => {
      try {
        if (taskId) {
          setTask(await fetchTask(taskId));
          router.push('/(app)/(drawer)/screens/taskDetails');
          return;
        }
        if (leadId) {
          setLead(await fetchLead(leadId));
          router.push('/(app)/(drawer)/screens/leadDetailFromTask');
          return;
        }
        if (trainingId) {
          router.push({pathname: '/screens/trainings/[id]', params: {id: trainingId}});
          return;
        }
        if (screen && screen in SCREENS) {
          router.push(SCREENS[screen as keyof typeof SCREENS]);
          return;
        }
      } catch (error) {
        // Deleted, or no longer visible to this person
        console.log('Could not open the notification target', error);
      }
      router.push('/(app)/(drawer)/screens/notification/notification');
    },
    [router, setTask, setLead],
  );
};

// Home can mount again (logout and login), and the last tap is still reported then
const handled = new Set<string>();

/** Listens for taps on notifications. Use it once, on a screen that needs login. */
export const useNotificationNavigation = () => {
  const open = useOpenNotification();

  useEffect(() => {
    const handle = (id: string | undefined, data: any) => {
      if (id) {
        if (handled.has(id)) return;
        handled.add(id);
      }
      open({taskId: data?.taskId, leadId: data?.leadId, trainingId: data?.trainingId, screen: data?.screen});
    };

    // Shown by the phone (app was in the background or closed)
    const onRemote = (message: any) => {
      if (message) handle(message.messageId, message.data);
    };
    messaging().getInitialNotification().then(onRemote);
    const unsubscribeRemote = messaging().onNotificationOpenedApp(onRemote);

    // Shown by this app (app was open)
    const onLocal = (response: Notifications.NotificationResponse | null) => {
      const request = response?.notification.request;
      if (request?.content.data?.[SHOWN_BY_APP]) handle(request.identifier, request.content.data);
    };
    Notifications.getLastNotificationResponseAsync().then(onLocal);
    const subscription = Notifications.addNotificationResponseReceivedListener(onLocal);

    return () => {
      unsubscribeRemote();
      subscription.remove();
    };
  }, []);
};

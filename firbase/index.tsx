import {useEffect, useState} from 'react';
import {Platform} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import {requestNotifications} from 'react-native-permissions';
import {apiClient, URIS} from '~/services/api';
import {registerNotificationChannel} from './Notification';

async function requestUserPermission() {
  const authStatus = await messaging().requestPermission();
  if (Platform.OS === 'android') {
    await requestNotifications(['alert', 'badge', 'sound']);
  }
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
}

/** Asks for permission and returns this phone's push token */
export const useFirebase = () => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        await registerNotificationChannel();
      } catch (error) {
        console.warn('[useFirebase] Notification channel was not created', error);
      }
      try {
        if (await requestUserPermission()) {
          setFcmToken(await messaging().getToken());
        }
      } catch (error) {
        console.error('[useFirebase] Error initializing FCM:', error);
      }
    };
    init();

    return messaging().onTokenRefresh(setFcmToken);
  }, []);

  return [fcmToken];
};

/**
 * Logout: this phone must stop getting this person's notifications. Call it
 * before the login token is cleared; the header is read right away.
 */
export const unregisterPushToken = async () => {
  const authorization = apiClient.headers.Authorization;
  if (!authorization) return;
  try {
    const fcmToken = await messaging().getToken();
    await apiClient.patch(
      URIS.REMOVE_TOKEN,
      {fcmToken},
      {headers: {Authorization: authorization}},
    );
  } catch (error) {
    // Offline or no Play Services. The next person to log in here takes the token over.
    console.warn('[logout] Push token was not removed', error);
  }
};

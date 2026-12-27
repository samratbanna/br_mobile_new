import {getSecureValue} from '~/services/secure-store.service';
import {showMessage} from './Notification';

const isLoggedIn = async () => !!(await getSecureValue('access'));

/** App is open: the phone shows nothing by itself, so the app has to */
export const foregroundNotificationHandler = async (message: any) => {
  if (await isLoggedIn()) await showMessage(message);
};

/** App is in the background or closed */
export const backgroundNotificationHandler = async (message: any) => {
  // The phone has already shown a message that has a title and text
  if (message?.notification) return;
  if (await isLoggedIn()) await showMessage(message);
};

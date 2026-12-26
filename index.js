// App entry. Firebase ka background handler React ke bahar, sabse pehle
// register hona chahiye — app band ho tab bhi (headless) notification
// isi se dikhta hai. Pehle ye app/_layout.tsx ke useEffect me tha, jo
// background me chalta hi nahi.
import messaging from '@react-native-firebase/messaging';
import {backgroundNotificationHandler} from './firbase/backGroundService';

messaging().setBackgroundMessageHandler(backgroundNotificationHandler);

require('expo-router/entry');

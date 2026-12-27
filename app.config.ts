import fs from 'fs';
import path from 'path';
import type {ConfigContext, ExpoConfig} from 'expo/config';
import {AndroidConfig, withAndroidManifest, type ConfigPlugin} from 'expo/config-plugins';

/**
 * White-label app config.
 *
 * Har organization ki app isi code se banti hai. Org-specific values
 * `whitelabel/brand.json` se aati hain aur images/Firebase files
 * `assets/brand/` se. Repo me BR (Brain Recoding) ki default values
 * committed hain; CoachUniverse Builder apne workspace me dono ko org ke
 * data se overwrite karke `expo prebuild --clean` chalata hai.
 *
 * brand.json ka shape backend ka `buildBusinessAppConfigJson` banata hai
 * (brainrecoding_backend: src/modules/business-app/business-app-rules.ts).
 * Shape badle to dono jagah `schemaVersion` badhayein.
 */

/**
 * expo-notifications `com.google.firebase.messaging.default_notification_color`
 * ko brand color pe set karta hai, aur @react-native-firebase/messaging ki
 * library manifest me wahi key `@color/white` ke saath hai — release build me
 * manifest merger fail hota hai. App ki value jeete, isliye tools:replace.
 */
const FCM_COLOR_KEY = 'com.google.firebase.messaging.default_notification_color';
const withFcmNotificationColorOverride: ConfigPlugin = (cfg) =>
  withAndroidManifest(cfg, (c) => {
    const manifest = c.modResults.manifest;
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    const item = app['meta-data']?.find((m) => m.$['android:name'] === FCM_COLOR_KEY);
    if (item) (item.$ as Record<string, string>)['tools:replace'] = 'android:resource';
    return c;
  });

const ROOT = __dirname;
const BRAND_DIR = './assets/brand';

type Brand = {
  schemaVersion: number;
  organizationId: string;
  orgSlug: string;
  name: string;
  androidLabel?: string;
  companyName?: string;
  scheme: string;
  /** Optional — Expo project slug (dev client scheme / EAS). Khaali = scheme. */
  slug?: string;
  version: string;
  android: {package: string; versionCode: number | null};
  ios: {bundleIdentifier: string; buildNumber: string; teamId?: string};
  colors: {
    primary: string;
    secondary?: string;
    header?: string;
    accent?: string;
    splashBackground?: string;
    iconBackground?: string;
    navBar?: string;
  };
  links: {baseUrl: string; privacyPolicyUrl: string; accountDeletionUrl?: string};
  support: {phone?: string; email?: string};
  /** Builder build ke waqt likhta hai (backend nahi) — JS lib/appConfig.ts padhta hai */
  features?: {blockScreenCapture?: boolean};
};

function loadBrand(): Brand {
  const file = path.join(ROOT, 'whitelabel', 'brand.json');
  const brand = JSON.parse(fs.readFileSync(file, 'utf8')) as Brand;
  if (brand.schemaVersion !== 1) {
    throw new Error(
      `whitelabel/brand.json schemaVersion ${brand.schemaVersion} is not supported (only 1 is supported)`,
    );
  }
  const missing: string[] = [];
  if (!brand.name) missing.push('name');
  if (!brand.version) missing.push('version');
  if (!brand.scheme) missing.push('scheme');
  if (!brand.colors?.primary) missing.push('colors.primary');
  if (!brand.links?.baseUrl) missing.push('links.baseUrl');
  if (!brand.android?.package && !brand.ios?.bundleIdentifier) {
    missing.push('android.package / ios.bundleIdentifier');
  }
  if (missing.length) {
    throw new Error(`whitelabel/brand.json is incomplete, missing: ${missing.join(', ')}`);
  }
  return brand;
}

/** File ho to path, warna undefined — jo platform org ne liya hi nahi uski file nahi hoti */
const brandFile = (name: string) =>
  fs.existsSync(path.join(ROOT, BRAND_DIR, name)) ? `${BRAND_DIR}/${name}` : undefined;

export default ({config}: ConfigContext): ExpoConfig => {
  const brand = loadBrand();
  const splashBackground = brand.colors.splashBackground || '#FFFFFF';
  const iconBackground = brand.colors.iconBackground || '#FFFFFF';
  const notificationIcon = brandFile('notification-icon.png');

  const plugins: ExpoConfig['plugins'] = [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    'expo-web-browser',
    '@react-native-firebase/app',
    '@react-native-firebase/messaging',
    ['expo-build-properties', {ios: {useFrameworks: 'static'}}],
    '@react-native-community/datetimepicker',
    'expo-image',
    'expo-sharing',
    [
      'expo-splash-screen',
      {
        image: `${BRAND_DIR}/splash.png`,
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: splashBackground,
      },
    ],
    'expo-status-bar',
  ];
  if (notificationIcon) {
    plugins.push(['expo-notifications', {icon: notificationIcon, color: brand.colors.primary}]);
  }

  const result: ExpoConfig = {
    ...config,
    name: brand.name,
    // slug Expo project ki pehchaan hai (EAS / dev client scheme). BR purana
    // slug rakhta hai; baaki orgs ka scheme hi slug.
    slug: brand.slug || brand.scheme,
    version: brand.version,
    orientation: 'portrait',
    icon: `${BRAND_DIR}/icon.png`,
    scheme: brand.scheme,
    userInterfaceStyle: 'light', // app UI light-only hai; phone dark mode me bhi light
    ios: {
      supportsTablet: true,
      bundleIdentifier: brand.ios.bundleIdentifier || undefined,
      buildNumber: brand.ios.buildNumber || undefined,
      googleServicesFile: brandFile('GoogleService-Info.plist'),
      entitlements: {'aps-environment': 'production'},
      infoPlist: {
        UIBackgroundModes: ['remote-notification'],
      },
    },
    android: {
      package: brand.android.package || undefined,
      versionCode: brand.android.versionCode || undefined,
      adaptiveIcon: {
        foregroundImage: `${BRAND_DIR}/adaptive-icon.png`,
        backgroundColor: iconBackground,
      },
      googleServicesFile: brandFile('google-services.json'),
      // Google Play rejects apps that ask for photo/video access without a core
      // need for it. expo-screen-capture adds READ_MEDIA_IMAGES to detect
      // screenshots on Android 13; we only block them, which needs no permission.
      blockedPermissions: [
        'android.permission.READ_MEDIA_IMAGES',
        'android.permission.READ_MEDIA_VIDEO',
        'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
      ],
    },
    web: {
      bundler: 'metro',
      output: 'static',
    },
    plugins,
    experiments: {typedRoutes: true},
    extra: {
      // Purane screens yahi keys padhte hain (support.tsx, login.tsx)
      supportNo: brand.support?.phone || '',
      supportMail: brand.support?.email || '',
      appLogo: '',
      whitelabel: {
        organizationId: brand.organizationId,
        orgSlug: brand.orgSlug,
      },
    },
  };
  return notificationIcon ? withFcmNotificationColorOverride(result) : result;
};

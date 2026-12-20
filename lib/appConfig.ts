import {Platform} from 'react-native';
import brand from '../whitelabel/brand.json';

/**
 * App ke andar org ki pehchaan aur branding — ek hi jagah se.
 *
 * Values `whitelabel/brand.json` se bundle time pe aati hain (wahi file jo
 * app.config.ts native build ke liye padhta hai), isliye JS aur native
 * kabhi alag org ke nahi ho sakte.
 */

const withTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

const colors = {
  primary: brand.colors.primary,
  secondary: brand.colors.secondary || '#2E3343',
  header: brand.colors.header || '#25232F',
  accent: brand.colors.accent || brand.colors.primary,
  navBar: brand.colors.navBar || brand.colors.header || '#25232F',
  splashBackground: brand.colors.splashBackground || '#FFFFFF',
};

export const APP_CONFIG = {
  organizationId: brand.organizationId || '',
  /** Backend login isi se staff ko org tak simit karta hai — khaali = purana behaviour */
  orgSlug: brand.orgSlug || '',
  name: brand.name,
  companyName: brand.companyName || brand.name,
  baseUrl: withTrailingSlash(brand.links.baseUrl),
  privacyPolicyUrl: brand.links.privacyPolicyUrl || '',
  accountDeletionUrl: brand.links.accountDeletionUrl || '',
  supportPhone: brand.support?.phone || '',
  supportEmail: brand.support?.email || '',
  colors,
  /**
   * Screenshot / screen recording band — CoachUniverse Builder ke "Block screen
   * capture" switch se brand.json me aata hai. Na ho to band nahi (testing).
   */
  blockScreenCapture:
    (brand as {features?: {blockScreenCapture?: boolean}}).features?.blockScreenCapture === true,
  version: brand.version,
  /** Store wala build number — update gate isi se milata hai */
  buildNumber:
    Platform.OS === 'ios'
      ? Number(brand.ios.buildNumber) || 0
      : Number(brand.android.versionCode) || 0,
};

export type AppConfig = typeof APP_CONFIG;

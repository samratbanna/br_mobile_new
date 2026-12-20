import {Platform, ViewStyle} from 'react-native';
import {palette, tones} from '~/whitelabel/palette';
import type {Tone, ToneName} from '~/whitelabel/palette';

export {palette, tones};
export type {Tone, ToneName};

/** Font family names registered in app/_layout.tsx */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const radius = {sm: 12, md: 16, lg: 22, xl: 28, header: 32};

const shadow = (y: number, blur: number, opacity: number, elevation: number): ViewStyle =>
  Platform.select({
    ios: {
      shadowColor: palette.ink,
      shadowOffset: {width: 0, height: y},
      shadowOpacity: opacity,
      shadowRadius: blur / 2,
    },
    default: {elevation, shadowColor: palette.ink},
  }) as ViewStyle;

export const shadows = {
  card: shadow(8, 24, 0.07, 2),
  raised: shadow(12, 30, 0.14, 6),
  floating: shadow(10, 30, 0.18, 10),
};

/**
 * Lead status → pill label + tone. Ek hi mapping har jagah (list, detail,
 * dashboard) taaki ek status ka rang kahin alag na dikhe.
 */
const LEAD_STATUS_META: Record<string, {label: string; tone: ToneName}> = {
  PENDING: {label: 'New', tone: 'neutral'},
  RINGING: {label: 'Ringing', tone: 'info'},
  NON_CONTACTABLE: {label: 'Not reachable', tone: 'neutral'},
  FOLLOWUP: {label: 'Follow-up', tone: 'info'},
  MEETING_SCHEDULED: {label: 'Meeting set', tone: 'warn'},
  DEMO_SCHEDULED: {label: 'Demo set', tone: 'warn'},
  FINISHED: {label: 'Demo done', tone: 'warn'},
  DONE: {label: 'Registered', tone: 'success'},
  CONVERTED: {label: 'Converted', tone: 'success'},
  NOT_INTERESTED: {label: 'Not interested', tone: 'danger'},
  REJECTED: {label: 'Rejected', tone: 'danger'},
  DUPLICATE: {label: 'Duplicate', tone: 'neutral'},
  WRONG_NO: {label: 'Wrong number', tone: 'danger'},
  IN_PROCESS: {label: 'In process', tone: 'info'},
};

export function leadStatusMeta(status?: string | null): {label: string; tone: ToneName} {
  if (!status) return {label: 'New', tone: 'neutral'};
  return (
    LEAD_STATUS_META[status] ?? {
      label: status
        .toLowerCase()
        .split('_')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      tone: 'neutral',
    }
  );
}

/** Task status → pill */
const TASK_STATUS_META: Record<string, {label: string; tone: ToneName}> = {
  PENDING: {label: 'Pending', tone: 'neutral'},
  IN_PROGRESS: {label: 'In progress', tone: 'info'},
  COMPLETED: {label: 'Completed', tone: 'success'},
  HOLD: {label: 'On hold', tone: 'warn'},
  CANCELLED: {label: 'Cancelled', tone: 'danger'},
  UNASSIGNED: {label: 'Unassigned', tone: 'neutral'},
};

export function taskStatusMeta(status?: string | null): {label: string; tone: ToneName} {
  if (!status) return {label: 'Pending', tone: 'neutral'};
  return TASK_STATUS_META[status] ?? leadStatusMeta(status);
}

/** Stable avatar tint from a name */
const AVATAR_TONES: ToneName[] = ['success', 'info', 'warn', 'pink', 'green', 'neutral'];
export function avatarTone(name?: string | null): Tone {
  const s = name || '?';
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return tones[AVATAR_TONES[h % AVATAR_TONES.length]];
}

export function initialsOf(name?: string | null): string {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** ₹ amount in Indian grouping: 124000 → ₹1,24,000 */
export function formatINR(value?: number | null): string {
  const n = Math.round(Number(value) || 0);
  return `₹${n.toLocaleString('en-IN')}`;
}

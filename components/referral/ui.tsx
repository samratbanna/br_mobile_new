import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {ChevronRight} from 'lucide-react-native';
import {APP_CONFIG} from '~/lib/appConfig';
import {showErrorToast} from '~/lib/Toast';
import {Press, Avatar as DsAvatar, Chip, Pill as DsPill} from '~/components/ds';
import {fonts, palette, radius, shadows, tones, ToneName} from '~/lib/theme';

/**
 * Refer & Earn screens ka chhota design system — ab app ke naye design system
 * (`components/ds` + `lib/theme`) par chalta hai, taaki referral screens baaki
 * app jaisi dikhein. Export names wahi hain (ReferralHomeCard bhi yahin se leta hai).
 */

/** Brand colour readable on white (links, numbers, icons) */
export const BRAND = palette.primaryText;

export const C = {
  ink: palette.text,
  body: palette.body,
  muted: palette.muted,
  line: palette.line,
  soft: palette.field,
  page: palette.canvas,
  white: '#FFFFFF',
  green: tones.success.fg,
  greenBg: tones.success.bg,
  amber: tones.warn.fg,
  amberBg: tones.warn.bg,
  red: tones.danger.fg,
  redBg: tones.danger.bg,
  blue: tones.info.fg,
  blueBg: tones.info.bg,
  violet: tones.pink.fg,
  violetBg: tones.pink.bg,
};

export const F = {
  regular: fonts.regular,
  medium: fonts.medium,
  semibold: fonts.semibold,
  bold: fonts.bold,
};

/** Hex + alpha (0–1) — brand color ke halke shade */
export const tint = (hex: string, alpha: number) => {
  const h = String(hex || '').replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6);
  const n = parseInt(full || '000000', 16);
  if (Number.isNaN(n)) return `rgba(0,0,0,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

export const inr = (n: any, opts: {decimals?: boolean} = {}) => {
  const v = Number(n) || 0;
  const s = opts.decimals
    ? v.toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 2})
    : Math.round(v).toLocaleString('en-IN');
  return `₹${s}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = (d: any) => {
  if (!d) return '—';
  const x = new Date(d);
  if (Number.isNaN(+x)) return '—';
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};

export const errorText = (e: any, fallback = 'Something went wrong') => {
  const m = e?.message;
  if (Array.isArray(m)) return m.join(', ');
  return typeof m === 'string' && m ? m : fallback;
};

// ── Share ──────────────────────────────────────────────────────────────

/** Native share sheet — WhatsApp, copy, sab yahi se */
export const shareText = async (message: string) => {
  try {
    await Share.share({message});
  } catch (e) {
    showErrorToast('Could not open share');
  }
};

/** Seedha WhatsApp — na ho to share sheet */
export const shareOnWhatsApp = async (message: string) => {
  const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
  try {
    const can = await Linking.canOpenURL(url);
    if (can) return await Linking.openURL(url);
  } catch (e) {
    // neeche share sheet
  }
  return shareText(message);
};

/** Lead invite: `name` and `link` belong to the partner who is sharing */
export const leadInviteMessage = (link: string, name?: string) => {
  const sender = String(name || '').trim();
  return (
    `Hi! ${sender ? `I’m ${sender}. ` : ''}👋\n\n` +
    `I’d love to be a part of your growth journey and welcome you to the ${APP_CONFIG.companyName} Family. ❤️\n\n` +
    `Share your details below for a personal call.\n${link}`
  );
};

export const siteInviteMessage = (link: string) =>
  `Explore courses and programs at ${APP_CONFIG.companyName}:\n${link}`;

// ── Pieces ─────────────────────────────────────────────────────────────

export const Card = ({children, style}: {children: React.ReactNode; style?: ViewStyle | ViewStyle[]}) => (
  <View style={[s.card, style as any]}>{children}</View>
);

export const SectionTitle = ({title, right}: {title: string; right?: React.ReactNode}) => (
  <View style={s.sectionRow}>
    <Text style={s.sectionTitle}>{title}</Text>
    {right}
  </View>
);

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'grey' | 'brand';

/** Purane tone names → app-wide tones (same colours as every other pill) */
export const TONE_MAP: Record<Tone, ToneName> = {
  green: 'success',
  amber: 'warn',
  red: 'danger',
  blue: 'info',
  violet: 'pink',
  grey: 'neutral',
  brand: 'success',
};

const TONES: Record<Tone, {fg: string; bg: string}> = {
  green: tones.success,
  amber: tones.warn,
  red: tones.danger,
  blue: tones.info,
  violet: tones.pink,
  grey: tones.neutral,
  brand: {fg: palette.primaryText, bg: palette.primarySoft},
};

export const Pill = ({label, tone = 'grey', style}: {label: string; tone?: Tone; style?: ViewStyle}) => (
  <DsPill label={label} tone={TONE_MAP[tone] || 'neutral'} style={style} />
);

/** Ek line me filter chips (horizontal scroll) */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: {key: T; label: string; count?: number}[];
  value: T;
  onChange: (k: T) => void;
  style?: ViewStyle;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{flexGrow: 0, overflow: 'visible'}}
      contentContainerStyle={[s.chips, style]}>
      {options.map(o => (
        <Chip key={o.key} label={o.label} count={o.count} active={o.key === value} onPress={() => onChange(o.key)} />
      ))}
    </ScrollView>
  );
}

export const StatTile = ({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  style,
  onPress,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: Tone;
  style?: ViewStyle;
  /** Makes the whole tile tappable and shows a small arrow */
  onPress?: () => void;
}) => {
  const content = (
    <>
      {icon ? <View style={[s.statIcon, {backgroundColor: TONES[tone].bg}]}>{icon}</View> : null}
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.statLabel} numberOfLines={1}>
        {label}
      </Text>
      {hint ? (
        <Text style={s.statHint} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </>
  );
  if (!onPress) return <View style={[s.stat, style]}>{content}</View>;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={[label, value, hint].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({pressed}) => [s.stat, style, pressed && {opacity: 0.7}]}>
      {content}
      <ChevronRight size={18} color={palette.faint} style={s.statArrow} />
    </Press>
  );
};

export const Avatar = ({name, size = 40}: {name?: string; size?: number}) => <DsAvatar name={name} size={size} />;

export const Empty = ({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) => (
  <View style={s.empty}>
    <View style={s.emptyIcon}>{icon}</View>
    <Text style={s.emptyTitle}>{title}</Text>
    {text ? <Text style={s.emptyText}>{text}</Text> : null}
    {action ? <View style={{marginTop: 16}}>{action}</View> : null}
  </View>
);

export const Btn = ({
  label,
  onPress,
  icon,
  variant = 'primary',
  loading,
  disabled,
  style,
  textStyle,
}: {
  label: string;
  onPress?: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'dark' | 'light' | 'outline' | 'whatsapp';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}) => {
  const v = {
    primary: {bg: palette.ink, fg: C.white, border: palette.ink},
    dark: {bg: palette.ink, fg: C.white, border: palette.ink},
    light: {bg: palette.primarySoft, fg: palette.primaryText, border: palette.primarySoft},
    outline: {bg: palette.surface, fg: palette.text, border: palette.border},
    whatsapp: {bg: tones.green.solid, fg: C.white, border: tones.green.solid},
  }[variant];
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled || !!loading, busy: !!loading}}
      onPress={onPress}
      disabled={disabled || loading}
      style={({pressed}) => [
        s.btn,
        {backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1},
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[s.btnText, {color: v.fg}, textStyle]}>{label}</Text>
        </>
      )}
    </Press>
  );
};

export const ListFooter = ({loading, done, count}: {loading?: boolean; done?: boolean; count: number}) =>
  loading ? (
    <ActivityIndicator style={{marginVertical: 18}} color={BRAND} />
  ) : done && count > 0 ? (
    <Text style={s.footer}>That's everything</Text>
  ) : null;

export const s = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    padding: 18,
    ...shadows.card,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {fontFamily: fonts.bold, fontSize: 17, color: palette.text},
  chips: {gap: 8, paddingVertical: 4},
  stat: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    padding: 16,
    ...shadows.card,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statArrow: {position: 'absolute', top: 16, right: 14},
  statLabel: {fontFamily: fonts.semibold, fontSize: 12, color: palette.muted, marginTop: 2},
  statValue: {fontFamily: fonts.extrabold, fontSize: 22, color: palette.text},
  statHint: {fontFamily: fonts.medium, fontSize: 12, color: palette.faint, marginTop: 4},
  empty: {alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32},
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {fontFamily: fonts.bold, fontSize: 17, color: palette.text, textAlign: 'center'},
  emptyText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: palette.muted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  btn: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {fontFamily: fonts.extrabold, fontSize: 15},
  footer: {textAlign: 'center', color: palette.faint, fontFamily: fonts.semibold, fontSize: 12, marginVertical: 18},
});

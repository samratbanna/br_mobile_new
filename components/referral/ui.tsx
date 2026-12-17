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
import {APP_CONFIG} from '~/lib/appConfig';
import {showErrorToast} from '~/lib/Toast';

/**
 * Refer & Earn screens ka chhota design system — ek jaise cards, pills,
 * amount format. Brand color org ka (whitelabel/brand.json).
 */

export const BRAND = APP_CONFIG.colors.primary;

export const C = {
  ink: '#101828',
  body: '#475467',
  muted: '#98A2B3',
  line: '#EAECF0',
  soft: '#F9FAFB',
  page: '#F5F6F8',
  white: '#FFFFFF',
  green: '#12B76A',
  greenBg: '#ECFDF3',
  amber: '#F79009',
  amberBg: '#FFFAEB',
  red: '#F04438',
  redBg: '#FEF3F2',
  blue: '#2E90FA',
  blueBg: '#EFF8FF',
  violet: '#7A5AF8',
  violetBg: '#F4F3FF',
};

export const F = {
  regular: 'Urbanist',
  medium: 'UrbanistMedium',
  semibold: 'UrbanistSemiBold',
  bold: 'UrbanistBold',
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

export const leadInviteMessage = (link: string, name?: string) =>
  `Hi! ${name ? `${name} here. ` : ''}I'd love to help you get started with ${APP_CONFIG.companyName}. ` +
  `Share your details here and our team will call you back:\n${link}`;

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

const TONES: Record<Tone, {fg: string; bg: string}> = {
  green: {fg: '#027A48', bg: C.greenBg},
  amber: {fg: '#B54708', bg: C.amberBg},
  red: {fg: '#B42318', bg: C.redBg},
  blue: {fg: '#175CD3', bg: C.blueBg},
  violet: {fg: '#5925DC', bg: C.violetBg},
  grey: {fg: '#344054', bg: '#F2F4F7'},
  brand: {fg: BRAND, bg: tint(BRAND, 0.1)},
};

export const Pill = ({label, tone = 'grey', style}: {label: string; tone?: Tone; style?: ViewStyle}) => (
  <View style={[s.pill, {backgroundColor: TONES[tone].bg}, style]}>
    <View style={[s.pillDot, {backgroundColor: TONES[tone].fg}]} />
    <Text style={[s.pillText, {color: TONES[tone].fg}]}>{label}</Text>
  </View>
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
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, style]}>
      {options.map(o => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[s.chip, on && {backgroundColor: C.ink, borderColor: C.ink}]}>
            <Text style={[s.chipText, on && {color: C.white}]}>{o.label}</Text>
            {o.count !== undefined ? (
              <View style={[s.chipCount, on && {backgroundColor: 'rgba(255,255,255,0.18)'}]}>
                <Text style={[s.chipCountText, on && {color: C.white}]}>{o.count}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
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
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: Tone;
  style?: ViewStyle;
}) => (
  <View style={[s.stat, style]}>
    {icon ? <View style={[s.statIcon, {backgroundColor: TONES[tone].bg}]}>{icon}</View> : null}
    <Text style={s.statLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    {hint ? (
      <Text style={s.statHint} numberOfLines={1}>
        {hint}
      </Text>
    ) : null}
  </View>
);

export const Avatar = ({name, size = 40}: {name?: string; size?: number}) => {
  const initials =
    String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0]?.toUpperCase() || '')
      .join('') || '?';
  return (
    <View style={[s.avatar, {width: size, height: size, borderRadius: size / 2}]}>
      <Text style={[s.avatarText, {fontSize: size * 0.36}]}>{initials}</Text>
    </View>
  );
};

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
    primary: {bg: BRAND, fg: C.white, border: BRAND},
    dark: {bg: C.ink, fg: C.white, border: C.ink},
    light: {bg: tint(BRAND, 0.1), fg: BRAND, border: 'transparent'},
    outline: {bg: C.white, fg: C.ink, border: C.line},
    whatsapp: {bg: '#25D366', fg: C.white, border: '#25D366'},
  }[variant];
  return (
    <Pressable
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
    </Pressable>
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
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    padding: 16,
    shadowColor: '#101828',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 2},
    elevation: 1,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: {fontFamily: F.bold, fontSize: 17, color: C.ink},
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillDot: {width: 6, height: 6, borderRadius: 3, marginRight: 5},
  pillText: {fontFamily: F.semibold, fontSize: 12},
  chips: {gap: 8, paddingVertical: 2},
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  chipText: {fontFamily: F.semibold, fontSize: 14, color: C.body},
  chipCount: {
    marginLeft: 6,
    paddingHorizontal: 6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F7',
  },
  chipCountText: {fontFamily: F.bold, fontSize: 11, color: C.body},
  stat: {
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    padding: 14,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statLabel: {fontFamily: F.medium, fontSize: 13, color: C.body},
  statValue: {fontFamily: F.bold, fontSize: 22, color: C.ink, marginTop: 2},
  statHint: {fontFamily: F.medium, fontSize: 12, color: C.muted, marginTop: 2},
  avatar: {backgroundColor: tint(BRAND, 0.12), alignItems: 'center', justifyContent: 'center'},
  avatarText: {fontFamily: F.bold, color: BRAND},
  empty: {alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24},
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: tint(BRAND, 0.08),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {fontFamily: F.bold, fontSize: 18, color: C.ink, textAlign: 'center'},
  emptyText: {
    fontFamily: F.medium,
    fontSize: 14,
    color: C.body,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  btn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {fontFamily: F.bold, fontSize: 15},
  footer: {textAlign: 'center', color: C.muted, fontFamily: F.medium, marginVertical: 18},
});

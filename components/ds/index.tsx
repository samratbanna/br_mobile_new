/**
 * Redesign design system — har screen yahi pieces use kare, taaki poori app
 * ek jaisi dikhe. Rang `lib/theme.ts` (brand.json se) aate hain.
 *
 * Pattern: dark <InkHeader> upar (curved bottom), uske neeche canvas par
 * white <Card>s. Ek screen pe sirf ek "highlight" (bright) action.
 */
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle, Defs, LinearGradient, Path, Stop} from 'react-native-svg';
import {ChevronLeft, Inbox, LucideIcon} from 'lucide-react-native';
import {
  avatarTone,
  fonts,
  initialsOf,
  palette,
  radius,
  shadows,
  tones,
  ToneName,
} from '~/lib/theme';

/* ----------------------------------------------------------------- Press */

/**
 * Pressable jiska `style={({pressed}) => …}` sach mein chalta hai.
 * NativeWind (css-interop) Pressable ko wrap karta hai aur function-style
 * ko gira deta hai — isliye flex, background, selected state gayab ho jaate
 * the. Yahan pressed state khud track karke plain style pass karte hain.
 */
export function Press({style, onPressIn, onPressOut, ...rest}: PressableProps) {
  const [pressed, setPressed] = React.useState(false);
  const resolved =
    typeof style === 'function' ? style({pressed, hovered: false} as any) : style;
  return (
    <Pressable
      {...rest}
      onPressIn={e => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={StyleSheet.flatten(resolved as StyleProp<ViewStyle>)}
    />
  );
}

/* ------------------------------------------------------------------ Text */

type TVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'overline';

const T_STYLES: Record<TVariant, TextStyle> = {
  display: {fontFamily: fonts.extrabold, fontSize: 38, letterSpacing: -1, color: palette.text},
  title: {fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: -0.5, color: palette.text},
  heading: {fontFamily: fonts.bold, fontSize: 17, color: palette.text},
  body: {fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, color: palette.body},
  label: {fontFamily: fonts.bold, fontSize: 14, color: palette.text},
  caption: {fontFamily: fonts.semibold, fontSize: 12, color: palette.muted},
  overline: {
    fontFamily: fonts.extrabold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: palette.muted,
  },
};

export function T({
  variant = 'body',
  color,
  style,
  ...rest
}: TextProps & {variant?: TVariant; color?: string}) {
  return <Text {...rest} style={[T_STYLES[variant], color ? {color} : null, style]} />;
}

/* ---------------------------------------------------------------- Layout */

/** Full-screen canvas. `scroll` wraps children in a ScrollView. */
export function Screen({
  children,
  scroll,
  contentStyle,
  header,
  footer,
  bottomInset = 110,
  refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  /** space kept free at the bottom for the floating tab bar / action bar */
  bottomInset?: number;
  refreshControl?: React.ComponentProps<typeof ScrollView>['refreshControl'];
}) {
  if (scroll) {
    return (
      <View style={{flex: 1, backgroundColor: palette.canvas}}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={{paddingBottom: bottomInset}}>
          {header}
          <View style={[{paddingHorizontal: 16, gap: 16}, contentStyle]}>{children}</View>
        </ScrollView>
        {footer}
      </View>
    );
  }
  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      {header}
      <View style={[{flex: 1}, contentStyle]}>{children}</View>
      {footer}
    </View>
  );
}

/** Decorative concentric rings drawn in the header corner */
function Rings({side = 'right'}: {side?: 'right' | 'left'}) {
  return (
    <Svg
      pointerEvents="none"
      width={320}
      height={320}
      viewBox="0 0 300 300"
      style={{position: 'absolute', top: -120, [side]: -120} as ViewStyle}>
      {[140, 100, 60].map(r => (
        <Circle key={r} cx={150} cy={150} r={r} fill="none" stroke={palette.inkLine} strokeWidth={1.5} />
      ))}
    </Svg>
  );
}

/**
 * Dark curved header. Status bar ke neeche se shuru hota hai (safe-area top
 * khud leta hai). `overlap` = neeche kitni jagah chhodni hai jahan agla
 * card upar chadhega (us card pe `marginTop: -overlap + 22` jaisa lagao).
 */
export function InkHeader({
  title,
  subtitle,
  onBack,
  right,
  left,
  children,
  overlap = 0,
  rings = true,
  compact,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  left?: React.ReactNode;
  children?: React.ReactNode;
  overlap?: number;
  rings?: boolean;
  compact?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: palette.ink,
        paddingTop: insets.top + (compact ? 8 : 14),
        paddingHorizontal: 20,
        paddingBottom: 22 + overlap,
        borderBottomLeftRadius: radius.header,
        borderBottomRightRadius: radius.header,
        overflow: 'hidden',
      }}>
      {rings ? <Rings /> : null}
      {title || onBack || right || left ? (
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46}}>
          {onBack ? <GlassButton icon={ChevronLeft} label="Back" onPress={onBack} /> : null}
          {left}
          <View style={{flex: 1, minWidth: 0}}>
            {title ? (
              <T variant={onBack ? 'heading' : 'title'} color="#fff" numberOfLines={1}>
                {title}
              </T>
            ) : null}
            {subtitle ? (
              <T variant="caption" color={palette.inkMuted} style={{marginTop: 2, fontSize: 13}} numberOfLines={1}>
                {subtitle}
              </T>
            ) : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Square icon button for dark headers */
export function GlassButton({
  icon: Icon,
  label,
  onPress,
  highlight,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  highlight?: boolean;
  badge?: boolean;
}) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({pressed}) => ({
        width: 46,
        height: 46,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: highlight ? palette.highlight : palette.inkSoft,
        opacity: pressed ? 0.8 : 1,
      })}>
      <Icon size={20} color={highlight ? palette.onHighlight : '#fff'} strokeWidth={2} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 10,
            right: 11,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: tones.danger.solid,
            borderWidth: 2,
            borderColor: palette.ink,
          }}
        />
      ) : null}
    </Press>
  );
}

/** Square icon button for light surfaces */
export function IconButton({
  icon: Icon,
  label,
  onPress,
  tone = 'neutral',
  size = 40,
  solid,
}: {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  tone?: ToneName;
  size?: number;
  /** filled ink button */
  solid?: boolean;
}) {
  const t = tones[tone];
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({pressed}) => ({
        width: size,
        height: size,
        borderRadius: size * 0.32,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: solid ? palette.ink : tone === 'neutral' ? palette.field : t.bg,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Icon size={size * 0.44} color={solid ? '#fff' : t.fg} strokeWidth={2} />
    </Press>
  );
}

export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
}) {
  const base: ViewStyle = {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    padding: padded ? 18 : 0,
    ...shadows.card,
  };
  if (onPress) {
    return (
      <Press
        accessibilityRole="button"
        onPress={onPress}
        style={({pressed}) => [base, {opacity: pressed ? 0.85 : 1}, style]}>
        {children}
      </Press>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

/** Dark hero card (used for the single most important block on a screen) */
export function InkCard({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return (
    <View
      style={[
        {backgroundColor: palette.ink, borderRadius: 24, padding: 20, overflow: 'hidden', ...shadows.raised},
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, style]}>
      <T variant="heading">{title}</T>
      {action ? (
        <Press accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <T variant="caption" color={palette.primaryText} style={{fontFamily: fonts.bold, fontSize: 13}}>
            {action}
          </T>
        </Press>
      ) : null}
    </View>
  );
}

export function Divider({style}: {style?: StyleProp<ViewStyle>}) {
  return <View style={[{height: 1, backgroundColor: palette.line}, style]} />;
}

/* ------------------------------------------------------------- Controls */

type ButtonVariant = 'ink' | 'highlight' | 'soft' | 'danger' | 'outline';

export function Button({
  label,
  onPress,
  variant = 'ink',
  icon: Icon,
  loading,
  disabled,
  style,
  size = 'lg',
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'lg' | 'md' | 'sm';
}) {
  const v = {
    ink: {bg: palette.ink, fg: '#fff', border: palette.ink},
    highlight: {bg: palette.highlight, fg: palette.onHighlight, border: palette.highlight},
    soft: {bg: palette.field, fg: palette.text, border: palette.field},
    danger: {bg: tones.danger.bg, fg: tones.danger.fg, border: tones.danger.bg},
    outline: {bg: palette.surface, fg: palette.text, border: palette.border},
  }[variant];
  const h = size === 'lg' ? 52 : size === 'md' ? 44 : 36;
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled || !!loading, busy: !!loading}}
      disabled={disabled || loading}
      onPress={onPress}
      style={({pressed}) => [
        {
          height: h,
          paddingHorizontal: size === 'sm' ? 14 : 18,
          borderRadius: size === 'sm' ? 12 : 16,
          backgroundColor: v.bg,
          borderWidth: 1.5,
          borderColor: v.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {Icon ? <Icon size={size === 'sm' ? 16 : 18} color={v.fg} strokeWidth={2.2} /> : null}
          <Text style={{fontFamily: fonts.extrabold, fontSize: size === 'sm' ? 13 : 15, color: v.fg}}>{label}</Text>
        </>
      )}
    </Press>
  );
}

/** Pill filter chip. Put several inside <ChipRow>. */
export function Chip({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count?: number | string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Press
      accessibilityRole="tab"
      accessibilityState={{selected: !!active}}
      onPress={onPress}
      style={{
        height: 38,
        paddingHorizontal: 14,
        borderRadius: 13,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: active ? palette.ink : palette.surface,
        ...(active ? null : shadows.card),
      }}>
      <Text style={{fontFamily: fonts.semibold, fontSize: 13, color: active ? '#fff' : palette.body}}>{label}</Text>
      {count !== undefined ? (
        <Text style={{fontFamily: fonts.bold, fontSize: 11, color: active ? palette.highlight : palette.faint}}>
          {count}
        </Text>
      ) : null}
    </Press>
  );
}

export function ChipRow({
  children,
  style,
  scrollRef,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scrollRef?: React.Ref<ScrollView>;
}) {
  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{flexGrow: 0}}
      contentContainerStyle={[{gap: 8, paddingHorizontal: 16, paddingVertical: 4}, style]}>
      {children}
    </ScrollView>
  );
}

/** Segmented control. `tone="dark"` sits on an InkHeader. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  tone = 'light',
  fit,
  style,
}: {
  options: {label: string; value: V}[];
  value: V;
  onChange: (v: V) => void;
  tone?: 'light' | 'dark';
  /** Tab width follows its label — for 5 tabs, where equal widths cut the long ones */
  fit?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const dark = tone === 'dark';
  return (
    <View
      accessibilityRole="tablist"
      style={[
        {
          flexDirection: 'row',
          gap: 4,
          padding: 4,
          borderRadius: 15,
          backgroundColor: dark ? palette.inkSoft : '#E6ECEE',
        },
        style,
      ]}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <Press
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            onPress={() => onChange(o.value)}
            style={{
              ...(fit ? {flexGrow: 1, flexShrink: 1, flexBasis: 'auto', paddingHorizontal: 4} : {flex: 1}),
              height: 38,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? '#fff' : 'transparent',
            }}>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: on ? fonts.bold : fonts.semibold,
                fontSize: 13,
                color: on ? palette.text : dark ? palette.inkMuted : palette.muted,
              }}>
              {o.label}
            </Text>
          </Press>
        );
      })}
    </View>
  );
}

/* --------------------------------------------------------------- Display */

export function Pill({label, tone = 'neutral', style}: {label: string; tone?: ToneName; style?: StyleProp<ViewStyle>}) {
  const t = tones[tone];
  return (
    <View style={[{backgroundColor: t.bg, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start'}, style]}>
      <Text numberOfLines={1} style={{fontFamily: fonts.bold, fontSize: 11, color: t.fg}}>
        {label}
      </Text>
    </View>
  );
}

export function Avatar({name, size = 44, tone}: {name?: string | null; size?: number; tone?: ToneName}) {
  const t = tone ? tones[tone] : avatarTone(name);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.33,
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{fontFamily: fonts.extrabold, fontSize: size * 0.32, color: t.fg}}>{initialsOf(name)}</Text>
    </View>
  );
}

export function IconTile({icon: Icon, tone = 'neutral', size = 44}: {icon: LucideIcon; tone?: ToneName; size?: number}) {
  const t = tones[tone];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.33,
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon size={size * 0.45} color={t.fg} strokeWidth={2} />
    </View>
  );
}

export function ProgressBar({
  value,
  color = palette.primary,
  track = palette.line,
  height = 6,
}: {
  value: number;
  color?: string;
  track?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={{height, borderRadius: height, backgroundColor: track, overflow: 'hidden'}}>
      <View style={{width: `${pct * 100}%`, height, borderRadius: height, backgroundColor: color}} />
    </View>
  );
}

/** Label + value row with an icon tile (lead / profile details) */
export function InfoRow({
  icon,
  label,
  value,
  first,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value?: string | number | null;
  first?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: palette.line,
      }}>
      <IconTile icon={icon} size={36} />
      <View style={{flex: 1, minWidth: 0}}>
        <T variant="caption">{label}</T>
        <T variant="label" style={{marginTop: 1}}>
          {value === undefined || value === null || value === '' ? '—' : String(value)}
        </T>
      </View>
    </View>
  );
  return onPress ? (
    <Press accessibilityRole="button" onPress={onPress}>
      {content}
    </Press>
  ) : (
    content
  );
}

export function EmptyState({
  title,
  subtitle,
  icon: Icon = Inbox,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32, gap: 10}}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 24,
          backgroundColor: palette.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 6,
        }}>
        <Icon size={30} color={palette.primaryText} strokeWidth={1.8} />
      </View>
      <T variant="heading" style={{textAlign: 'center'}}>
        {title}
      </T>
      {subtitle ? <T style={{textAlign: 'center', color: palette.muted}}>{subtitle}</T> : null}
      {action ? <Button label={action} onPress={onAction} size="md" style={{marginTop: 8}} /> : null}
    </View>
  );
}

/** Floating white bar pinned to the bottom for a screen's main actions */
export function ActionBar({children}: {children: React.ReactNode}) {
  return (
    <View
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: 14,
        padding: 8,
        borderRadius: 22,
        backgroundColor: palette.surface,
        flexDirection: 'row',
        gap: 8,
        ...shadows.floating,
      }}>
      {children}
    </View>
  );
}

/** Round floating add button, sits above the tab bar */
export function Fab({icon: Icon, label, onPress, bottom = 96}: {icon: LucideIcon; label: string; onPress?: () => void; bottom?: number}) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => ({
        position: 'absolute',
        right: 20,
        bottom,
        width: 58,
        height: 58,
        borderRadius: 20,
        backgroundColor: palette.highlight,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        ...shadows.raised,
      })}>
      <Icon size={26} color={palette.onHighlight} strokeWidth={2.4} />
    </Press>
  );
}

/** Small numeric stat: big number over a caption */
export function Stat({
  value,
  label,
  color,
  align = 'center',
  onDark,
}: {
  value: string | number;
  label: string;
  color?: string;
  align?: 'center' | 'left';
  onDark?: boolean;
}) {
  return (
    <View style={{flex: 1, alignItems: align === 'center' ? 'center' : 'flex-start'}}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{fontFamily: fonts.extrabold, fontSize: 22, color: color ?? (onDark ? '#fff' : palette.text)}}>
        {value}
      </Text>
      <Text style={{fontFamily: fonts.semibold, fontSize: 12, marginTop: 2, color: onDark ? palette.inkMuted : palette.muted}}>
        {label}
      </Text>
    </View>
  );
}

/* ---------------------------------------------------------------- Charts */

/** Donut chart. Segments with value 0 are skipped. */
export function Donut({
  segments,
  size = 128,
  stroke = 14,
  centerValue,
  centerLabel,
}: {
  segments: {value: number; color: string}[];
  size?: number;
  stroke?: number;
  centerValue?: string | number;
  centerLabel?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + (x.value > 0 ? x.value : 0), 0);
  const gap = total > 0 && segments.filter(s => s.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  return (
    <View style={{width: size, height: size}}>
      <Svg width={size} height={size} style={{transform: [{rotate: '-90deg'}]}}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={palette.line} strokeWidth={stroke} />
        {total > 0
          ? segments.map((s, i) => {
              if (s.value <= 0) return null;
              const len = (s.value / total) * c;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${Math.max(len - gap, 0.1)} ${c}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })
          : null}
      </Svg>
      <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}]}>
        {centerValue !== undefined ? (
          <Text style={{fontFamily: fonts.extrabold, fontSize: size * 0.19, color: palette.text}}>{centerValue}</Text>
        ) : null}
        {centerLabel ? <Text style={{fontFamily: fonts.semibold, fontSize: 11, color: palette.muted}}>{centerLabel}</Text> : null}
      </View>
    </View>
  );
}

/** Progress ring (single value 0–1) */
export function Ring({
  value,
  size = 64,
  stroke = 7,
  color = palette.highlight,
  track = palette.inkLine,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={{width: size, height: size}}>
      <Svg width={size} height={size} style={{transform: [{rotate: '-90deg'}]}}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {pct > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${pct * c} ${c}`}
          />
        ) : null}
      </Svg>
      <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center'}]}>{children}</View>
    </View>
  );
}

/** Area sparkline for dark surfaces */
export function Sparkline({
  data,
  width,
  height = 64,
  color = palette.highlight,
}: {
  data: number[];
  width: number;
  height?: number;
  color?: string;
}) {
  if (!data.length || width <= 0) return <View style={{height}} />;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const pad = 6;
  const step = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const pts = data.map((v, i) => [pad + i * step, pad + (height - pad * 2) * (1 - (v - min) / span)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${height} L${pts[0][0].toFixed(1)} ${height}Z`;
  const last = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill="url(#spark)" />
      <Path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={last[0]} cy={last[1]} r={4.5} fill={palette.ink} stroke={color} strokeWidth={2.5} />
    </Svg>
  );
}

/** Legend row: dot · label · value */
export function LegendRow({color, label, value}: {color: string; label: string; value: string | number}) {
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
      <View style={{width: 10, height: 10, borderRadius: 5, backgroundColor: color}} />
      <T style={{flex: 1, fontSize: 13, color: palette.body}}>{label}</T>
      <T variant="label" style={{fontSize: 13}}>
        {value}
      </T>
    </View>
  );
}

export type {LucideIcon, PressableProps};

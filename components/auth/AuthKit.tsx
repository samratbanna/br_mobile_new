/**
 * Auth screens ke shared pieces (login, OTP, password) — redesign style.
 * Dark hero upar, white sheet neeche, inputs ek jaise.
 */
import React, {useState} from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Circle} from 'react-native-svg';
import {Eye, EyeOff, LucideIcon} from 'lucide-react-native';
import {T} from '~/components/ds';
import {KeyboardArea, KeyboardScrollView, useKeyboardInset} from '~/components/ds/keyboard';
import {Icon} from '~/components/navigation/TabBarIcon';
import {fonts, palette, radius, shadows, tones} from '~/lib/theme';

export const FIELD_BG = '#F8FAFA';

/* ------------------------------------------------------------- Field */

export function AuthField({
  label,
  labelRight,
  icon: LeadIcon,
  prefix,
  right,
  error,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextInputProps & {
  label?: string;
  labelRight?: React.ReactNode;
  icon?: LucideIcon;
  prefix?: string;
  right?: React.ReactNode;
  error?: string | false | null;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{gap: 8}}>
      {label || labelRight ? (
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
          {label ? (
            <T variant="label" color={palette.body} style={{fontSize: 13}}>
              {label}
            </T>
          ) : (
            <View />
          )}
          {labelRight}
        </View>
      ) : null}
      <View
        style={{
          height: 56,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: error ? tones.danger.fg : focused ? palette.primary : palette.border,
          backgroundColor: focused ? palette.surface : FIELD_BG,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          gap: 12,
        }}>
        {LeadIcon ? <LeadIcon size={20} color={focused ? palette.primary : palette.muted} strokeWidth={1.9} /> : null}
        {prefix ? (
          <T
            variant="label"
            style={{fontSize: 16, paddingRight: 12, borderRightWidth: 1.5, borderRightColor: palette.border}}>
            {prefix}
          </T>
        ) : null}
        <TextInput
          placeholderTextColor={palette.faint}
          {...inputProps}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            {flex: 1, minWidth: 0, height: '100%', fontFamily: fonts.semibold, fontSize: 16, color: palette.text},
            style,
          ]}
        />
        {right}
      </View>
      {error ? (
        <T variant="caption" color={tones.danger.fg} style={{fontSize: 13}}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** Eye toggle for password fields — `hidden` = text abhi chhupa hai */
export function EyeToggle({hidden, onPress}: {hidden: boolean; onPress: () => void}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
      onPress={onPress}
      hitSlop={12}
      style={{width: 32, height: 44, alignItems: 'center', justifyContent: 'center'}}>
      {hidden ? <EyeOff size={20} color={palette.muted} /> : <Eye size={20} color={palette.muted} />}
    </Pressable>
  );
}

export const OTP_LENGTH = 6;

/**
 * OTP ke 6 box. Dikhte 6 hain par input ek hi hai (upar, transparent) — isliye
 * email se copy kiya code paste aur keyboard ka autofill dono chalte hain.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  invalid,
}: {
  value: string;
  onChange: (code: string) => void;
  /** chhatha digit aate hi */
  onComplete?: (code: string) => void;
  invalid?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);
  return (
    <View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{flexDirection: 'row', gap: 8}}>
        {Array.from({length: OTP_LENGTH}, (_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 60,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderColor: invalid
                ? tones.danger.fg
                : focused && i === activeIndex
                  ? palette.primary
                  : palette.border,
              backgroundColor: FIELD_BG,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <T style={{fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 30, color: palette.text}}>
              {value[i] ?? ''}
            </T>
          </View>
        ))}
      </View>
      <TextInput
        accessibilityLabel={`${OTP_LENGTH} digit code`}
        value={value}
        onChangeText={text => {
          const code = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
          onChange(code);
          if (code.length === OTP_LENGTH && value.length !== OTP_LENGTH) onComplete?.(code);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus
        caretHidden
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        // 0 pe iOS touch hi nahi leta
        style={[StyleSheet.absoluteFill, {opacity: 0.02}]}
      />
    </View>
  );
}

/** Small text link (Forgot?, Contact support) */
export function TextLink({label, onPress, size = 13}: {label: string; onPress?: () => void; size?: number}) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12}>
      <T style={{fontFamily: fonts.bold, fontSize: size, color: palette.primaryText}}>{label}</T>
    </Pressable>
  );
}

/* --------------------------------------------------------- Brand mark */

/** Org logo in a white rounded tile. Default = bundled brand logo. */
export function BrandMark({size = 56, source}: {size?: number; source?: ImageSourcePropType}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: palette.surface,
        alignItems: 'center',
        justifyContent: 'center',
        padding: size * 0.14,
        ...shadows.card,
      }}>
      {source ? (
        <Image source={source} style={{width: '100%', height: '100%'}} resizeMode="contain" />
      ) : (
        <Icon icon="logo" imgMode="contain" style={{width: size * 0.72, height: size * 0.72}} />
      )}
    </View>
  );
}

/* --------------------------------------------------- Hero + sheet layout */

/** Field ke neeche itna aur dikhe — agla field ya submit button keyboard me na chhupe */
export const AUTH_KEEP_BELOW = 92;

function HeroDecor() {
  return (
    <Svg
      pointerEvents="none"
      width={390}
      height={330}
      viewBox="0 0 390 330"
      style={{position: 'absolute', top: 0, right: 0}}>
      <Circle cx={330} cy={70} r={150} fill="none" stroke={palette.inkLine} strokeWidth={1.5} />
      <Circle cx={330} cy={70} r={105} fill="none" stroke={palette.inkLine} strokeWidth={1.5} />
      <Circle cx={330} cy={70} r={60} fill={palette.inkSoft} />
      <Circle cx={300} cy={170} r={8} fill={palette.highlight} />
      <Circle cx={360} cy={40} r={5} fill={tones.warn.solid} />
      <Circle cx={250} cy={60} r={4} fill={tones.pink.solid} />
    </Svg>
  );
}

/**
 * Login style layout: dark hero (logo, headline, tagline) + white sheet with
 * 32px top radius. Keyboard khule to hero chhota hota hai aur focused field +
 * uske neeche ka button keyboard ke upar scroll ho jaate hain.
 */
export function AuthLayout({
  headline,
  tagline,
  logo,
  children,
}: {
  headline: string;
  tagline?: string;
  logo?: ImageSourcePropType;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const compactHero = useKeyboardInset() > 0;
  return (
    <View style={{flex: 1, backgroundColor: palette.ink}}>
      <KeyboardArea>
        <KeyboardScrollView
          keepBelow={AUTH_KEEP_BELOW}
          bounces={false}
          contentContainerStyle={{flexGrow: 1}}>
          <View
            style={{
              paddingTop: insets.top + 24,
              paddingHorizontal: 28,
              paddingBottom: compactHero ? 28 : 44,
              overflow: 'hidden',
            }}>
            <HeroDecor />
            <BrandMark source={logo} />
            {!compactHero ? (
              <>
                <T
                  style={{
                    marginTop: 40,
                    fontFamily: fonts.extrabold,
                    fontSize: 32,
                    lineHeight: 38,
                    letterSpacing: -1,
                    color: '#fff',
                    maxWidth: 300,
                  }}>
                  {headline}
                </T>
                {tagline ? (
                  <T style={{marginTop: 12, fontSize: 14, lineHeight: 21, color: palette.inkMuted, maxWidth: 280}}>
                    {tagline}
                  </T>
                ) : null}
              </>
            ) : null}
          </View>
          <View
            style={{
              flexGrow: 1,
              backgroundColor: palette.surface,
              borderTopLeftRadius: radius.header,
              borderTopRightRadius: radius.header,
              paddingHorizontal: 24,
              paddingTop: 28,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
              gap: 18,
            }}>
            {children}
          </View>
        </KeyboardScrollView>
      </KeyboardArea>
    </View>
  );
}

/** Sheet footer: support + privacy line, sheet ke neeche chipka */
export function AuthFooter({
  onSupport,
  onPrivacy,
}: {
  onSupport?: () => void;
  onPrivacy?: () => void;
}) {
  return (
    <View style={{marginTop: 'auto', paddingTop: 12, alignItems: 'center', gap: 4}}>
      {onSupport ? (
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
          <T style={{fontSize: 13, color: palette.muted}}>Trouble signing in?</T>
          <TextLink label="Contact support" onPress={onSupport} />
        </View>
      ) : null}
      {onPrivacy ? (
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
          <T style={{fontSize: 13, color: palette.muted}}>By continuing you agree to our</T>
          <TextLink label="Privacy policy" onPress={onPrivacy} />
        </View>
      ) : null}
    </View>
  );
}

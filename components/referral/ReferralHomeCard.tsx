import React from 'react';
import {Pressable, View} from 'react-native';
import {useRouter} from 'expo-router';
import Svg, {Path, Rect} from 'react-native-svg';
import {MessageCircle, Share2} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {useMyWallet, useReferralMe} from '~/services/referral.service';
import {Button, T} from '~/components/ds';
import {formatINR, palette} from '~/lib/theme';
import {leadInviteMessage, shareOnWhatsApp, shareText} from './ui';

/** Drawn gift illustration in brand colours */
function GiftArt() {
  return (
    <Svg width={88} height={88} viewBox="0 0 96 96" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={14} y={40} width={68} height={46} rx={10} fill={palette.primary} />
      <Rect x={8} y={28} width={80} height={18} rx={8} fill={palette.ink} />
      <Rect x={42} y={28} width={12} height={58} fill={palette.highlight} />
      <Path
        d="M48 28c-6-14-24-16-24-5 0 7 14 5 24 5zM48 28c6-14 24-16 24-5 0 7-14 5-24 5z"
        fill="none"
        stroke={palette.ink}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Home pe Refer & Earn — sirf referral partner ko (org pe Revenue Share on +
 * staff referral). Baaki sab ke liye kuch render nahi hota.
 */
export const ReferralHomeCard = () => {
  const router = useRouter();
  const {user} = useSessionContext();
  const me = useReferralMe(!!user?._id);
  const on = !!me.data?.enabled;
  const wallet = useMyWallet('all', on);
  if (!on) return null;

  const w = wallet.data?.wallet || {};
  const leadLink: string = me.data?.links?.leadForm || '';
  const msg = leadLink ? leadInviteMessage(leadLink, user?.name) : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Refer and Earn"
      onPress={() => router.push('/screens/referral')}
      style={({pressed}) => ({
        backgroundColor: palette.primarySoft,
        borderRadius: 22,
        padding: 20,
        opacity: pressed ? 0.92 : 1,
      })}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <View style={{flex: 1}}>
          <T variant="overline" color={palette.primaryText}>
            Refer & Earn
          </T>
          <T variant="heading" style={{marginTop: 6, lineHeight: 23}}>
            {formatINR(w.available)} ready to withdraw
          </T>
          <T style={{marginTop: 4, fontSize: 13}}>Total earned {formatINR(w.earnedLifetime)}</T>
        </View>
        <GiftArt />
      </View>
      {msg ? (
        <View style={{flexDirection: 'row', gap: 8, marginTop: 14}}>
          <Button label="Share link" icon={Share2} size="md" onPress={() => shareText(msg)} style={{flex: 1}} />
          <Button
            label="WhatsApp"
            icon={MessageCircle}
            size="md"
            variant="outline"
            onPress={() => shareOnWhatsApp(msg)}
            style={{flex: 1}}
          />
        </View>
      ) : null}
    </Pressable>
  );
};

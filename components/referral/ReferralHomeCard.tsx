import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {ChevronRight, Gift, MessageCircle, Share2} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {useMyWallet, useReferralMe} from '~/services/referral.service';
import {BRAND, C, F, inr, leadInviteMessage, shareOnWhatsApp, shareText} from './ui';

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
    <Pressable onPress={() => router.push('/screens/referral')} style={({pressed}) => [st.card, pressed && {opacity: 0.92}]}>
      <View style={st.glow} />
      <View style={st.row}>
        <View style={st.icon}>
          <Gift size={18} color={BRAND} />
        </View>
        <View style={{flex: 1}}>
          <Text style={st.title}>Refer & Earn</Text>
          <Text style={st.sub}>Share your link, get leads, earn revenue share</Text>
        </View>
        <ChevronRight size={20} color={C.white} />
      </View>
      <View style={st.stats}>
        <View style={{flex: 1}}>
          <Text style={st.label}>Available</Text>
          <Text style={st.value}>{inr(w.available)}</Text>
        </View>
        <View style={{flex: 1}}>
          <Text style={st.label}>Total earned</Text>
          <Text style={st.value}>{inr(w.earnedLifetime)}</Text>
        </View>
      </View>
      {msg ? (
        <View style={st.actions}>
          <Pressable onPress={() => shareOnWhatsApp(msg)} style={[st.action, {backgroundColor: '#25D366'}]}>
            <MessageCircle size={16} color={C.white} />
            <Text style={st.actionText}>WhatsApp</Text>
          </Pressable>
          <Pressable onPress={() => shareText(msg)} style={[st.action, {backgroundColor: 'rgba(255,255,255,0.2)'}]}>
            <Share2 size={16} color={C.white} />
            <Text style={st.actionText}>Share link</Text>
          </Pressable>
        </View>
      ) : null}
    </Pressable>
  );
};

const st = StyleSheet.create({
  card: {backgroundColor: BRAND, borderRadius: 20, padding: 16, marginTop: 14, overflow: 'hidden'},
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -70,
    right: -40,
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {fontFamily: F.bold, fontSize: 17, color: C.white},
  sub: {fontFamily: F.medium, fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 1},
  stats: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 12,
    padding: 12,
  },
  label: {fontFamily: F.medium, fontSize: 12, color: 'rgba(255,255,255,0.75)'},
  value: {fontFamily: F.bold, fontSize: 18, color: C.white, marginTop: 2},
  actions: {flexDirection: 'row', gap: 10, marginTop: 12},
  action: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionText: {fontFamily: F.bold, fontSize: 14, color: C.white},
});

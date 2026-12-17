import React from 'react';
import {Pressable, RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Gift,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react-native';
import Header from '../header';
import {CommonLoader} from '~/components/commonLoader';
import {useMyLeads, useMyWallet, useReferralMe} from '~/services/referral.service';
import {ShareLinkCard} from '~/components/referral/ShareLinkCard';
import {
  BRAND,
  C,
  Card,
  Empty,
  F,
  inr,
  SectionTitle,
  StatTile,
  tint,
} from '~/components/referral/ui';

/**
 * Refer & Earn — referral partner ka ghar. Kamaai, apni link share,
 * leads aur conversions ek jagah. Web admin ke "My wallet" jaisa hi data.
 */
export default function ReferralHome() {
  const router = useRouter();
  const me = useReferralMe();
  const on = !!me.data?.enabled;
  const wallet = useMyWallet('all', on);
  const leads = useMyLeads('ALL', '', on);

  const refreshing = me.isRefetching || wallet.isRefetching || leads.isRefetching;
  const onRefresh = () => {
    me.refetch();
    if (on) {
      wallet.refetch();
      leads.refetch();
    }
  };

  if (me.isLoading) {
    return (
      <Screen>
        <CommonLoader />
      </Screen>
    );
  }

  if (!on) {
    return (
      <Screen>
        <Empty
          icon={<Gift size={30} color={BRAND} />}
          title="Refer & Earn isn't on for you"
          text="Ask your admin to add you as a referral partner. Then log in again to see your link, leads and earnings here."
        />
      </Screen>
    );
  }

  const w = wallet.data?.wallet || {};
  const stats = wallet.data?.stats || {};
  const summary = leads.data?.pages?.[0]?.summary || {};
  const planName = me.data?.plan?.name || wallet.data?.plan?.name;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{padding: 16, paddingBottom: 40}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* Hero — kamaai */}
        <View style={st.hero}>
          <View style={st.heroGlow} />
          <View style={st.heroRow}>
            <Text style={st.heroLabel}>Available to withdraw</Text>
            {planName ? (
              <View style={st.planChip}>
                <BadgeCheck size={13} color={C.white} />
                <Text style={st.planText}>{planName}</Text>
              </View>
            ) : null}
          </View>
          <Text style={st.heroAmount}>{inr(w.available)}</Text>
          <View style={st.heroStats}>
            <HeroStat label="Total earned" value={inr(w.earnedLifetime)} />
            <View style={st.heroDivider} />
            <HeroStat label="Coming (EMI)" value={inr(w.due)} />
            <View style={st.heroDivider} />
            <HeroStat label="Paid out" value={inr(w.paid)} />
          </View>
          <Pressable
            onPress={() => router.push('/screens/referral/wallet')}
            style={({pressed}) => [st.heroBtn, pressed && {opacity: 0.85}]}>
            <Wallet size={17} color={BRAND} />
            <Text style={st.heroBtnText}>Open wallet</Text>
            <ArrowUpRight size={17} color={BRAND} />
          </Pressable>
        </View>

        <SectionTitle title="Share & get leads" />
        <ShareLinkCard me={me.data} />

        <SectionTitle
          title="Your leads"
          right={
            <Pressable onPress={() => router.push('/screens/referral/leads')} hitSlop={8}>
              <Text style={st.link}>View all</Text>
            </Pressable>
          }
        />
        <View style={st.grid}>
          <StatTile
            label="Total leads"
            value={String(summary.total ?? 0)}
            hint={`${summary.open ?? 0} open`}
            tone="blue"
            icon={<Users size={17} color="#175CD3" />}
          />
          <StatTile
            label="Converted"
            value={String(summary.converted ?? 0)}
            hint={
              summary.total
                ? `${Math.round(((summary.converted || 0) / summary.total) * 100)}% conversion`
                : 'No leads yet'
            }
            tone="green"
            icon={<BadgeCheck size={17} color="#027A48" />}
          />
        </View>
        <View style={[st.grid, {marginTop: 10}]}>
          <StatTile
            label="Students via you"
            value={String(stats.students ?? 0)}
            hint={`${stats.orders ?? 0} purchases`}
            tone="violet"
            icon={<UserPlus size={17} color="#5925DC" />}
          />
          <StatTile
            label="Sales via you"
            value={inr(stats.sales)}
            hint={`Earned ${inr(stats.earned)}`}
            tone="amber"
            icon={<Gift size={17} color="#B54708" />}
          />
        </View>

        <SectionTitle title="Quick actions" />
        <Card style={{paddingVertical: 4}}>
          <Row
            icon={<UserPlus size={18} color={BRAND} />}
            title="Add a lead"
            text="Know someone interested? Add them yourself"
            onPress={() => router.push({pathname: '/screens/referral/leads', params: {add: '1'}})}
          />
          <Row
            icon={<Users size={18} color={BRAND} />}
            title="My leads"
            text="Status of everyone you referred"
            onPress={() => router.push('/screens/referral/leads')}
          />
          <Row
            icon={<BadgeCheck size={18} color={BRAND} />}
            title="Conversions"
            text="Who joined, what they bought, your share"
            onPress={() => router.push('/screens/referral/conversions')}
          />
          <Row
            icon={<Wallet size={18} color={BRAND} />}
            title="Wallet & payouts"
            text="Earnings, EMI dues and withdrawals"
            onPress={() => router.push('/screens/referral/wallet')}
            last
          />
        </Card>

        <SectionTitle title="How it works" />
        <Card>
          {[
            ['Share your link', 'Send your lead link on WhatsApp or anywhere.'],
            ['They fill the form', 'The lead comes straight into your panel.'],
            ['They join', 'When the team converts them, the sale is yours.'],
            ['You earn', 'Your revenue share lands in your wallet.'],
          ].map(([t, d], i, arr) => (
            <View key={t} style={st.step}>
              <View style={st.stepCol}>
                <View style={st.stepNum}>
                  <Text style={st.stepNumText}>{i + 1}</Text>
                </View>
                {i < arr.length - 1 ? <View style={st.stepLine} /> : null}
              </View>
              <View style={{flex: 1, paddingBottom: i < arr.length - 1 ? 16 : 0}}>
                <Text style={st.stepTitle}>{t}</Text>
                <Text style={st.stepText}>{d}</Text>
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const Screen = ({children}: {children: React.ReactNode}) => (
  <SafeAreaView style={{flex: 1, backgroundColor: C.page}} edges={['top']}>
    <Header title="Refer & Earn" />
    {children}
  </SafeAreaView>
);

const HeroStat = ({label, value}: {label: string; value: string}) => (
  <View style={{flex: 1}}>
    <Text style={st.heroStatLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={st.heroStatValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const Row = ({
  icon,
  title,
  text,
  onPress,
  last,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onPress: () => void;
  last?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    style={({pressed}) => [st.row, !last && st.rowBorder, pressed && {opacity: 0.7}]}>
    <View style={st.rowIcon}>{icon}</View>
    <View style={{flex: 1}}>
      <Text style={st.rowTitle}>{title}</Text>
      <Text style={st.rowText}>{text}</Text>
    </View>
    <ChevronRight size={18} color={C.muted} />
  </Pressable>
);

const st = StyleSheet.create({
  hero: {
    backgroundColor: BRAND,
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: -90,
    right: -60,
  },
  heroRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  heroLabel: {fontFamily: F.semibold, fontSize: 14, color: 'rgba(255,255,255,0.85)'},
  planChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  planText: {fontFamily: F.bold, fontSize: 12, color: C.white},
  heroAmount: {fontFamily: F.bold, fontSize: 38, color: C.white, marginTop: 6},
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 14,
    padding: 12,
  },
  heroDivider: {width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 10},
  heroStatLabel: {fontFamily: F.medium, fontSize: 12, color: 'rgba(255,255,255,0.75)'},
  heroStatValue: {fontFamily: F.bold, fontSize: 16, color: C.white, marginTop: 2},
  heroBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroBtnText: {fontFamily: F.bold, fontSize: 15, color: BRAND},
  link: {fontFamily: F.bold, fontSize: 14, color: BRAND},
  grid: {flexDirection: 'row', gap: 10},
  row: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12},
  rowBorder: {borderBottomWidth: 1, borderBottomColor: C.line},
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: tint(BRAND, 0.08),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTitle: {fontFamily: F.bold, fontSize: 15, color: C.ink},
  rowText: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 1},
  step: {flexDirection: 'row'},
  stepCol: {alignItems: 'center', marginRight: 12},
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: tint(BRAND, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {fontFamily: F.bold, fontSize: 13, color: BRAND},
  stepLine: {flex: 1, width: 2, backgroundColor: C.line, marginVertical: 4},
  stepTitle: {fontFamily: F.bold, fontSize: 15, color: C.ink},
  stepText: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 2},
});

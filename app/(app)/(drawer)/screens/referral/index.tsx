import React from 'react';
import {Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Gift,
  LucideIcon,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react-native';
import {CommonLoader} from '~/components/commonLoader';
import {useMyLeads, useMyWallet, useReferralMe} from '~/services/referral.service';
import {ShareLinkCard} from '~/components/referral/ShareLinkCard';
import {Avatar, Card, EmptyState, IconTile, InkHeader, Pill, Screen, SectionHeader, T} from '~/components/ds';
import {fonts, leadStatusMeta, palette, tones, ToneName} from '~/lib/theme';
import {inr, StatTile} from '~/components/referral/ui';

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

  const back = () => router.back();

  if (me.isLoading) {
    return (
      <Screen header={<InkHeader title="Refer & Earn" onBack={back} />}>
        <CommonLoader />
      </Screen>
    );
  }

  if (!on) {
    return (
      <Screen header={<InkHeader title="Refer & Earn" onBack={back} />}>
        <EmptyState
          icon={Gift}
          title="Refer & Earn isn't on for you"
          subtitle="Ask your admin to add you as a referral partner. Then log in again to see your link, leads and earnings here."
        />
      </Screen>
    );
  }

  const w = wallet.data?.wallet || {};
  const stats = wallet.data?.stats || {};
  const summary = leads.data?.pages?.[0]?.summary || {};
  const recent: any[] = (leads.data?.pages?.[0]?.docs || []).slice(0, 3);
  const planName = me.data?.plan?.name || wallet.data?.plan?.name;

  return (
    <Screen
      scroll
      bottomInset={40}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      header={
        <InkHeader
          title="Refer & Earn"
          onBack={back}
          overlap={64}
          right={
            planName ? (
              <View style={st.planChip}>
                <BadgeCheck size={13} color={palette.onHighlight} />
                <Text style={st.planText} numberOfLines={1}>
                  {planName}
                </Text>
              </View>
            ) : null
          }>
          <T variant="caption" color={palette.inkMuted} style={{marginTop: 22, fontSize: 13}}>
            Available to withdraw
          </T>
          <View style={st.amountRow}>
            <Text style={st.amount} numberOfLines={1} adjustsFontSizeToFit>
              {inr(w.available)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open wallet to withdraw"
              onPress={() => router.push('/screens/referral/wallet')}
              style={({pressed}) => [st.withdraw, pressed && {opacity: 0.85}]}>
              <Text style={st.withdrawText}>Withdraw</Text>
              <ArrowRight size={16} color={palette.onHighlight} strokeWidth={2.4} />
            </Pressable>
          </View>
          <View style={{flexDirection: 'row', gap: 12, marginTop: 18}}>
            <HeroStat label="Total earned" value={inr(w.earnedLifetime)} />
            <HeroStat label="Paid out" value={inr(w.paid)} />
            <HeroStat label="Coming (EMI)" value={inr(w.due)} accent />
          </View>
        </InkHeader>
      }
      contentStyle={{marginTop: -64}}>
      <ShareLinkCard me={me.data} />

      <View style={{flexDirection: 'row', gap: 10}}>
        <StatTile
          label="Total leads"
          value={String(summary.total ?? 0)}
          hint={`${summary.open ?? 0} open`}
          tone="blue"
          icon={<Users size={17} color={tones.info.fg} />}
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
          icon={<BadgeCheck size={17} color={tones.success.fg} />}
        />
      </View>
      <View style={{flexDirection: 'row', gap: 10, marginTop: -6}}>
        <StatTile
          label="Students via you"
          value={String(stats.students ?? 0)}
          hint={`${stats.orders ?? 0} purchases`}
          tone="violet"
          icon={<UserPlus size={17} color={tones.pink.fg} />}
        />
        <StatTile
          label="Sales via you"
          value={inr(stats.sales)}
          hint={`Earned ${inr(stats.earned)}`}
          tone="amber"
          icon={<Gift size={17} color={tones.warn.fg} />}
        />
      </View>

      <Card style={{paddingBottom: recent.length ? 8 : 18}}>
        <SectionHeader
          title="Your leads"
          action="View all"
          onAction={() => router.push('/screens/referral/leads')}
        />
        {recent.length ? (
          recent.map((l: any, i: number) => {
            const meta = leadStatusMeta(l.status);
            return (
              <View key={String(l._id || i)} style={[st.leadRow, i === 0 && {borderTopWidth: 0, marginTop: 4}]}>
                <Avatar name={l.name || l.schoolName} size={40} />
                <View style={{flex: 1, minWidth: 0}}>
                  <T variant="label" numberOfLines={1}>
                    {l.name || l.schoolName || 'Lead'}
                  </T>
                  <T variant="caption" numberOfLines={1} style={{fontFamily: fonts.medium, marginTop: 1}}>
                    {l.contact || '—'}
                  </T>
                </View>
                {l.convertedTo && l.earned ? (
                  <Pill label={`+${inr(l.earned)}`} tone="success" />
                ) : (
                  <Pill label={meta.label} tone={meta.tone} />
                )}
              </View>
            );
          })
        ) : (
          <T variant="caption" style={{marginTop: 8, fontFamily: fonts.medium, fontSize: 13}}>
            No leads yet — share your link to get started.
          </T>
        )}
      </Card>

      <SectionHeader title="Quick actions" style={{marginTop: 4}} />
      <Card padded={false} style={{paddingHorizontal: 16}}>
        <Row
          icon={UserPlus}
          tone="success"
          title="Add a lead"
          text="Know someone interested? Add them yourself"
          onPress={() => router.push({pathname: '/screens/referral/leads', params: {add: '1'}})}
          first
        />
        <Row
          icon={Users}
          tone="info"
          title="My leads"
          text="Status of everyone you referred"
          onPress={() => router.push('/screens/referral/leads')}
        />
        <Row
          icon={BadgeCheck}
          tone="green"
          title="Conversions"
          text="Who joined, what they bought, your share"
          onPress={() => router.push('/screens/referral/conversions')}
        />
        <Row
          icon={Wallet}
          tone="warn"
          title="Wallet & payouts"
          text="Earnings, EMI dues and withdrawals"
          onPress={() => router.push('/screens/referral/wallet')}
        />
      </Card>

      <SectionHeader title="How it works" style={{marginTop: 4}} />
      <Card>
        {[
          ['Share your link', 'Send your lead link on WhatsApp or anywhere.'],
          ['They fill the form', 'The lead comes straight into your panel.'],
          ['They join', 'When the team converts them, the sale is yours.'],
          ['You earn', 'Your revenue share lands in your wallet.'],
        ].map(([t, d], i, arr) => (
          <View key={t} style={{flexDirection: 'row'}}>
            <View style={{alignItems: 'center', marginRight: 14}}>
              <View style={st.stepNum}>
                <Text style={st.stepNumText}>{i + 1}</Text>
              </View>
              {i < arr.length - 1 ? <View style={st.stepLine} /> : null}
            </View>
            <View style={{flex: 1, paddingBottom: i < arr.length - 1 ? 18 : 0}}>
              <T variant="label">{t}</T>
              <T variant="caption" style={{marginTop: 2, fontFamily: fonts.medium, fontSize: 13, lineHeight: 19}}>
                {d}
              </T>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const HeroStat = ({label, value, accent}: {label: string; value: string; accent?: boolean}) => (
  <View style={{flex: 1, minWidth: 0}}>
    <Text style={st.heroStatLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={[st.heroStatValue, accent && {color: palette.highlight}]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const Row = ({
  icon,
  tone,
  title,
  text,
  onPress,
  first,
}: {
  icon: LucideIcon;
  tone: ToneName;
  title: string;
  text: string;
  onPress: () => void;
  first?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={({pressed}) => [st.row, !first && st.rowBorder, pressed && {opacity: 0.7}]}>
    <IconTile icon={icon} tone={tone} size={40} />
    <View style={{flex: 1, minWidth: 0}}>
      <T variant="label" style={{fontSize: 15}}>
        {title}
      </T>
      <T variant="caption" numberOfLines={1} style={{marginTop: 2, fontFamily: fonts.medium, fontSize: 13}}>
        {text}
      </T>
    </View>
    <ChevronRight size={18} color={palette.faint} />
  </Pressable>
);

const st = StyleSheet.create({
  planChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 140,
    backgroundColor: palette.highlight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  planText: {fontFamily: fonts.extrabold, fontSize: 12, color: palette.onHighlight},
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  amount: {flex: 1, fontFamily: fonts.extrabold, fontSize: 40, letterSpacing: -1, color: '#fff'},
  withdraw: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: palette.highlight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  withdrawText: {fontFamily: fonts.extrabold, fontSize: 14, color: palette.onHighlight},
  heroStatLabel: {fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted},
  heroStatValue: {fontFamily: fonts.extrabold, fontSize: 16, color: '#fff', marginTop: 3},
  leadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14},
  rowBorder: {borderTopWidth: 1, borderTopColor: palette.line},
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {fontFamily: fonts.extrabold, fontSize: 13, color: palette.primaryText},
  stepLine: {flex: 1, width: 2, backgroundColor: palette.line, marginVertical: 4},
});

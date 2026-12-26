import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View} from 'react-native';
import {useRouter} from 'expo-router';
import {BadgeCheck, Search, X} from 'lucide-react-native';
import {useMyStudents, useMyWallet} from '~/services/referral.service';
import {Avatar, Card, EmptyState, InkHeader, Screen, T} from '~/components/ds';
import {fonts, palette, shadows, tones} from '~/lib/theme';
import {inr, ListFooter, Pill, shortDate} from '~/components/referral/ui';

const SOURCE_TONE: Record<string, any> = {
  LINK_SIGNUP: 'blue',
  LINK_PURCHASE: 'violet',
  LEAD: 'green',
  ADMIN: 'grey',
  SCHOOL: 'amber',
};

/**
 * Conversions — jo students mere link / lead se jude: kab jude, kitni
 * kharid, kitni sale, mera kitna share bana.
 */
export default function ReferralConversions() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const students = useMyStudents(query);
  const wallet = useMyWallet('all');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const rows = useMemo(() => (students.data?.pages || []).flatMap((p: any) => p?.docs || []), [students.data]);
  const total = students.data?.pages?.[0]?.totalDocs ?? 0;
  const stats = wallet.data?.stats || {};

  const header = (
    <View>
      <InkHeader title="Conversions" onBack={() => router.back()} overlap={30}>
        <View style={{flexDirection: 'row', gap: 12, marginTop: 20}}>
          <HeroStat label="Joined via you" value={String(stats.students ?? total)} />
          <HeroStat label="Sales" value={inr(stats.sales)} />
          <HeroStat label="Your share" value={inr(stats.earned)} accent />
        </View>
      </InkHeader>
      <View style={{paddingHorizontal: 16, marginTop: -30}}>
        <View style={st.searchBox}>
          <Search size={18} color={palette.faint} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search students"
            placeholderTextColor={palette.faint}
            style={st.searchInput}
          />
          {search ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} hitSlop={12}>
              <X size={16} color={palette.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={{height: 14}} />
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{paddingBottom: 40}}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{height: 10}} />}
        keyboardShouldPersistTaps="handled"
        renderItem={({item: d}) => (
          <View style={{paddingHorizontal: 16}}>
            <Card style={{padding: 16}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                <Avatar name={d.name} size={42} />
                <View style={{flex: 1, minWidth: 0}}>
                  <T variant="label" style={{fontSize: 15}} numberOfLines={1}>
                    {d.name || 'Student'}
                  </T>
                  <T variant="caption" numberOfLines={1} style={{marginTop: 2, fontFamily: fonts.medium}}>
                    {d.contact || '—'} · joined {shortDate(d.joinedAt)}
                  </T>
                </View>
                <Pill label={d.sourceLabel || 'Referral'} tone={SOURCE_TONE[d.source] || 'grey'} />
              </View>
              <View style={st.metrics}>
                <Metric label="Purchases" value={String(d.purchases ?? 0)} />
                <Metric label="Paid" value={inr(d.sales)} />
                <Metric label="Your share" value={inr(d.earned, {decimals: true})} strong />
              </View>
            </Card>
          </View>
        )}
        onEndReached={() => students.hasNextPage && !students.isFetchingNextPage && students.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={students.isRefetching}
            onRefresh={() => {
              students.refetch();
              wallet.refetch();
            }}
          />
        }
        ListEmptyComponent={
          students.isLoading ? (
            <ActivityIndicator color={palette.primaryText} style={{marginTop: 24}} />
          ) : (
            <EmptyState
              icon={query ? Search : BadgeCheck}
              title={query ? 'No matching students' : 'No conversions yet'}
              subtitle={
                query
                  ? undefined
                  : 'When someone joins through your link or lead, they show up here with your revenue share.'
              }
            />
          )
        }
        ListFooterComponent={
          <ListFooter loading={students.isFetchingNextPage} done={!students.hasNextPage} count={rows.length} />
        }
      />
    </Screen>
  );
}

const HeroStat = ({label, value, accent}: {label: string; value: string; accent?: boolean}) => (
  <View style={{flex: 1, minWidth: 0}}>
    <Text style={st.heroLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={[st.heroValue, accent && {color: palette.highlight}]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const Metric = ({label, value, strong}: {label: string; value: string; strong?: boolean}) => (
  <View style={{flex: 1, minWidth: 0}}>
    <Text style={st.mLabel}>{label}</Text>
    <Text style={[st.mValue, strong && {color: tones.success.fg}]} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const st = StyleSheet.create({
  heroLabel: {fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted},
  heroValue: {fontFamily: fonts.extrabold, fontSize: 20, color: '#fff', marginTop: 3},
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: palette.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 52,
    ...shadows.card,
  },
  searchInput: {flex: 1, fontFamily: fonts.medium, fontSize: 15, color: palette.text, padding: 0},
  metrics: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: palette.field,
    borderRadius: 14,
    padding: 12,
  },
  mLabel: {fontFamily: fonts.semibold, fontSize: 11, color: palette.muted},
  mValue: {fontFamily: fonts.extrabold, fontSize: 15, color: palette.text, marginTop: 2},
});

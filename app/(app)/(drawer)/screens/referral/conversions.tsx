import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {BadgeCheck, Search, X} from 'lucide-react-native';
import Header from '../header';
import {useMyStudents, useMyWallet} from '~/services/referral.service';
import {Avatar, BRAND, C, Card, Empty, F, inr, ListFooter, Pill, shortDate} from '~/components/referral/ui';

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
      <View style={st.summary}>
        <Cell label="Joined via you" value={String(stats.students ?? total)} />
        <View style={st.divider} />
        <Cell label="Sales" value={inr(stats.sales)} />
        <View style={st.divider} />
        <Cell label="Your share" value={inr(stats.earned)} color={BRAND} />
      </View>
      <View style={st.searchBox}>
        <Search size={18} color={C.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search students"
          placeholderTextColor={C.muted}
          style={st.searchInput}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <X size={16} color={C.muted} />
          </Pressable>
        ) : null}
      </View>
      <View style={{height: 12}} />
    </View>
  );

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: C.page}} edges={['top']}>
      <Header title="Conversions" />
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{padding: 16, paddingBottom: 40}}
        ItemSeparatorComponent={() => <View style={{height: 8}} />}
        keyboardShouldPersistTaps="handled"
        renderItem={({item: d}) => (
          <Card style={{padding: 14}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <Avatar name={d.name} size={42} />
              <View style={{flex: 1}}>
                <Text style={st.name} numberOfLines={1}>
                  {d.name || 'Student'}
                </Text>
                <Text style={st.sub} numberOfLines={1}>
                  {d.contact || '—'} · joined {shortDate(d.joinedAt)}
                </Text>
              </View>
              <Pill label={d.sourceLabel || 'Referral'} tone={SOURCE_TONE[d.source] || 'grey'} />
            </View>
            <View style={st.metrics}>
              <Metric label="Purchases" value={String(d.purchases ?? 0)} />
              <Metric label="Paid" value={inr(d.sales)} />
              <Metric label="Your share" value={inr(d.earned, {decimals: true})} strong />
            </View>
          </Card>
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
            <ActivityIndicator color={BRAND} style={{marginTop: 24}} />
          ) : (
            <Empty
              icon={<BadgeCheck size={28} color={BRAND} />}
              title={query ? 'No matching students' : 'No conversions yet'}
              text={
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
    </SafeAreaView>
  );
}

const Cell = ({label, value, color}: {label: string; value: string; color?: string}) => (
  <View style={{flex: 1, alignItems: 'center'}}>
    <Text style={[st.cellValue, color ? {color} : null]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={st.cellLabel}>{label}</Text>
  </View>
);

const Metric = ({label, value, strong}: {label: string; value: string; strong?: boolean}) => (
  <View style={{flex: 1}}>
    <Text style={st.mLabel}>{label}</Text>
    <Text style={[st.mValue, strong && {color: '#027A48'}]} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const st = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 16,
    marginBottom: 12,
  },
  divider: {width: 1, height: 32, backgroundColor: C.line},
  cellValue: {fontFamily: F.bold, fontSize: 20, color: C.ink},
  cellLabel: {fontFamily: F.medium, fontSize: 12, color: C.body, marginTop: 2},
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {flex: 1, fontFamily: F.medium, fontSize: 15, color: C.ink, padding: 0},
  name: {fontFamily: F.bold, fontSize: 16, color: C.ink},
  sub: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 2},
  metrics: {
    flexDirection: 'row',
    marginTop: 12,
    backgroundColor: C.soft,
    borderRadius: 12,
    padding: 12,
  },
  mLabel: {fontFamily: F.medium, fontSize: 12, color: C.body},
  mValue: {fontFamily: F.bold, fontSize: 15, color: C.ink, marginTop: 2},
});

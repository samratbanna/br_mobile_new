import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Modal from 'react-native-modal';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Clock,
  RotateCcw,
  Wallet as WalletIcon,
  X,
} from 'lucide-react-native';
import Header from '../header';
import {CommonLoader} from '~/components/commonLoader';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {
  RANGE_OPTIONS,
  RangeKey,
  useMyDues,
  useMyTransactions,
  useMyWallet,
  useRequestPayout,
} from '~/services/referral.service';
import {
  BRAND,
  Btn,
  C,
  Card,
  Chips,
  Empty,
  errorText,
  F,
  inr,
  ListFooter,
  Pill,
  SectionTitle,
  shortDate,
  StatTile,
  tint,
} from '~/components/referral/ui';

type Tab = 'ALL' | 'EARNING' | 'PAYOUT' | 'REFUND' | 'DUES';

const TABS: {key: Tab; label: string}[] = [
  {key: 'ALL', label: 'All activity'},
  {key: 'EARNING', label: 'Earnings'},
  {key: 'DUES', label: 'EMI dues'},
  {key: 'PAYOUT', label: 'Payouts'},
  {key: 'REFUND', label: 'Refunds'},
];

const PAYOUT_TONE: Record<string, any> = {PENDING: 'amber', APPROVED: 'green', PAID: 'green', REJECTED: 'red'};
const DUE_TONE: Record<string, any> = {DUE: 'blue', OVERDUE: 'red', RECEIVED: 'green', CANCELLED: 'grey'};
const DUE_LABEL: Record<string, string> = {DUE: 'Due', OVERDUE: 'Overdue', RECEIVED: 'Received', CANCELLED: 'Cancelled'};

/** Apna wallet — kamaai, EMI pe aane wala hissa, payout request */
export default function ReferralWallet() {
  const [range, setRange] = useState<RangeKey>('month');
  const [tab, setTab] = useState<Tab>('ALL');
  const [withdraw, setWithdraw] = useState(false);

  const wallet = useMyWallet(range);
  const txns = useMyTransactions(tab === 'DUES' ? 'EARNING' : tab === 'ALL' ? '' : tab);
  const dues = useMyDues('OPEN');

  const list: any = tab === 'DUES' ? dues : txns;
  const rows = useMemo(() => (list.data?.pages || []).flatMap((p: any) => p?.docs || []), [list.data]);

  const data = wallet.data || {};
  const w = data.wallet || {};
  const stats = data.stats || {};
  const settings = data.settings || {};
  const pendingRequests = (w.payoutRequests || []).filter((r: any) => r.status === 'PENDING');
  const dueTotals = dues.data?.pages?.[0]?.totals || {};

  if (wallet.isLoading) {
    return (
      <Screen>
        <CommonLoader />
      </Screen>
    );
  }

  if (wallet.data && wallet.data.enabled === false) {
    return (
      <Screen>
        <Empty
          icon={<WalletIcon size={30} color={BRAND} />}
          title="No wallet yet"
          text="Ask your admin to add you as a referral partner."
        />
      </Screen>
    );
  }

  const header = (
    <View>
      {/* Balance */}
      <View style={st.balance}>
        <View style={st.glow} />
        <Text style={st.balLabel}>Available balance</Text>
        <Text style={st.balAmount}>{inr(w.available, {decimals: true})}</Text>
        <View style={st.balRow}>
          <Mini label="In wallet" value={inr(w.balance)} />
          <Mini label="Requested" value={inr(w.pending)} />
          <Mini label="Paid out" value={inr(w.paid)} />
        </View>
        {settings.allowPayoutRequests !== false ? (
          <Pressable
            onPress={() => setWithdraw(true)}
            disabled={!(Number(w.available) > 0)}
            style={({pressed}) => [
              st.withdraw,
              !(Number(w.available) > 0) && {opacity: 0.6},
              pressed && {opacity: 0.85},
            ]}>
            <ArrowUpRight size={17} color={BRAND} />
            <Text style={st.withdrawText}>Request payout</Text>
          </Pressable>
        ) : (
          <Text style={st.balNote}>Payouts are handled by your admin.</Text>
        )}
      </View>

      {pendingRequests.length ? (
        <Card style={{marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12}}>
          <View style={[st.dot, {backgroundColor: C.amberBg}]}>
            <Clock size={18} color={C.amber} />
          </View>
          <View style={{flex: 1}}>
            <Text style={st.rowTitle}>
              {pendingRequests.length === 1
                ? `Payout of ${inr(pendingRequests[0].amount)} requested`
                : `${pendingRequests.length} payout requests pending`}
            </Text>
            <Text style={st.rowSub}>Waiting for admin approval</Text>
          </View>
        </Card>
      ) : null}

      <SectionTitle title="Performance" />
      <Chips options={RANGE_OPTIONS} value={range} onChange={setRange} />
      <View style={[st.grid, {marginTop: 12}]}>
        <StatTile label="Earned" value={inr(stats.earned)} hint={`${stats.orders ?? 0} sales`} tone="green" />
        <StatTile label="Sales via you" value={inr(stats.sales)} hint="Before GST share" tone="blue" />
      </View>
      <View style={[st.grid, {marginTop: 10}]}>
        <StatTile
          label="Coming (EMI)"
          value={inr(w.due)}
          hint={Number(w.dueOverdue) > 0 ? `${inr(w.dueOverdue)} overdue` : 'On upcoming EMIs'}
          tone="amber"
        />
        {Number(stats.teamOrders) > 0 ? (
          <StatTile label="Team earnings" value={inr(stats.teamEarned)} hint={`${stats.teamOrders} team sales`} tone="violet" />
        ) : (
          <StatTile label="Paid to you" value={inr(stats.paidOut)} hint="In this period" tone="violet" />
        )}
      </View>

      <SectionTitle title="History" />
      <Chips options={TABS} value={tab} onChange={setTab} />
      {tab === 'DUES' ? (
        <Text style={st.hint}>
          Share on EMIs still to be paid by the buyer — {inr(dueTotals.due)} pending
          {Number(dueTotals.overdue) > 0 ? `, ${inr(dueTotals.overdue)} overdue` : ''}. It moves to your
          wallet as each EMI is paid.
        </Text>
      ) : null}
      {tab === 'PAYOUT' && (w.payoutRequests || []).length ? (
        <Card style={{marginTop: 12, paddingVertical: 4}}>
          <Text style={[st.rowTitle, {paddingTop: 10}]}>Your requests</Text>
          {(w.payoutRequests || []).slice(0, 10).map((r: any, i: number, arr: any[]) => (
            <View
              key={String(r._id || i)}
              style={[st.reqRow, i < arr.length - 1 && {borderBottomWidth: 1, borderBottomColor: C.line}]}>
              <View style={{flex: 1}}>
                <Text style={st.rowTitle}>{inr(r.amount, {decimals: true})}</Text>
                <Text style={st.rowDate}>
                  {shortDate(r.requestedAt)}
                  {r.status === 'REJECTED' && r.reason ? ` · ${r.reason}` : ''}
                </Text>
              </View>
              <Pill
                label={String(r.status || '').charAt(0) + String(r.status || '').slice(1).toLowerCase()}
                tone={PAYOUT_TONE[r.status] || 'grey'}
              />
            </View>
          ))}
        </Card>
      ) : null}
      <View style={{height: 10}} />
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || r?.key || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{padding: 16, paddingBottom: 40}}
        renderItem={({item}) => (tab === 'DUES' ? <DueRow r={item} /> : <TxnRow t={item} />)}
        ItemSeparatorComponent={() => <View style={{height: 8}} />}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={wallet.isRefetching}
            onRefresh={() => {
              wallet.refetch();
              list.refetch();
            }}
          />
        }
        ListEmptyComponent={
          list.isLoading ? (
            <ActivityIndicator color={BRAND} style={{marginTop: 24}} />
          ) : (
            <Empty
              icon={<WalletIcon size={28} color={BRAND} />}
              title={tab === 'DUES' ? 'No EMI dues' : 'Nothing here yet'}
              text={
                tab === 'DUES'
                  ? 'When someone you referred buys on EMI, your upcoming share shows here.'
                  : 'Share your link — every sale through you shows up here.'
              }
            />
          )
        }
        ListFooterComponent={
          <ListFooter loading={list.isFetchingNextPage} done={!list.hasNextPage} count={rows.length} />
        }
      />
      <WithdrawSheet
        visible={withdraw}
        onClose={() => setWithdraw(false)}
        available={Number(w.available) || 0}
        minPayout={Number(settings.minPayout) || 0}
        tdsPercent={Number(settings.tdsPercent) || 0}
      />
    </Screen>
  );
}

const Screen = ({children}: {children: React.ReactNode}) => (
  <SafeAreaView style={{flex: 1, backgroundColor: C.page}} edges={['top']}>
    <Header title="Wallet" />
    {children}
  </SafeAreaView>
);

const Mini = ({label, value}: {label: string; value: string}) => (
  <View style={{flex: 1}}>
    <Text style={st.miniLabel}>{label}</Text>
    <Text style={st.miniValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const TxnRow = ({t}: {t: any}) => {
  const earning = t.type === 'EARNING';
  const refund = t.type === 'REFUND';
  const color = earning ? C.green : refund ? C.red : C.ink;
  const Icon = earning ? ArrowDownLeft : refund ? RotateCcw : ArrowUpRight;
  return (
    <Card style={st.item}>
      <View style={[st.dot, {backgroundColor: earning ? C.greenBg : refund ? C.redBg : '#F2F4F7'}]}>
        <Icon size={18} color={color} />
      </View>
      <View style={{flex: 1}}>
        <Text style={st.rowTitle} numberOfLines={1}>
          {t.title}
        </Text>
        {t.subtitle ? (
          <Text style={st.rowSub} numberOfLines={2}>
            {t.subtitle}
          </Text>
        ) : null}
        <Text style={st.rowDate}>{shortDate(t.date)}</Text>
      </View>
      <Text style={[st.amount, {color}]}>
        {earning ? '+' : '−'}
        {inr(t.amount, {decimals: true})}
      </Text>
    </Card>
  );
};

const DueRow = ({r}: {r: any}) => (
  <Card style={st.item}>
    <View style={[st.dot, {backgroundColor: r.status === 'OVERDUE' ? C.redBg : C.blueBg}]}>
      <CalendarClock size={18} color={r.status === 'OVERDUE' ? C.red : C.blue} />
    </View>
    <View style={{flex: 1}}>
      <Text style={st.rowTitle} numberOfLines={1}>
        {r.item}
      </Text>
      <Text style={st.rowSub} numberOfLines={1}>
        {r.buyer?.name ? `${r.buyer.name} · ` : ''}
        {r.emi}
      </Text>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6}}>
        <Pill label={DUE_LABEL[r.status] || r.status} tone={DUE_TONE[r.status] || 'grey'} />
        <Text style={st.rowDate}>Due {shortDate(r.dueDate)}</Text>
      </View>
    </View>
    <View style={{alignItems: 'flex-end'}}>
      <Text style={[st.amount, {color: C.ink}]}>{inr(r.pending, {decimals: true})}</Text>
      <Text style={st.rowDate}>of {inr(r.expected)}</Text>
    </View>
  </Card>
);

const WithdrawSheet = ({
  visible,
  onClose,
  available,
  minPayout,
  tdsPercent,
}: {
  visible: boolean;
  onClose: () => void;
  available: number;
  minPayout: number;
  tdsPercent: number;
}) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const {mutate, isPending} = useRequestPayout();
  const value = Number(amount) || 0;
  const tds = Math.round(value * tdsPercent) / 100;
  const tooLow = minPayout > 0 && value > 0 && value < minPayout;
  const tooHigh = value > available;

  const submit = () => {
    if (!(value > 0)) return showErrorToast('Enter an amount');
    if (tooLow) return showErrorToast(`Minimum payout is ${inr(minPayout)}`);
    if (tooHigh) return showErrorToast(`You can request up to ${inr(available)}`);
    mutate(
      {amount: value, note: note.trim() || undefined},
      {
        onSuccess: () => {
          showSuccessToast('Payout requested', 'Your admin will review it soon');
          setAmount('');
          setNote('');
          onClose();
        },
        onError: (e: any) => showErrorToast(errorText(e, 'Could not request payout')),
      },
    );
  };

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={{margin: 0, justifyContent: 'flex-end'}}
      avoidKeyboard>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={st.sheet}>
          <View style={st.sheetHead}>
            <Text style={st.sheetTitle}>Request payout</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={C.body} />
            </Pressable>
          </View>
          <Text style={st.sheetSub}>Available: {inr(available, {decimals: true})}</Text>

          <View style={st.amountBox}>
            <Text style={st.rupee}>₹</Text>
            <TextInput
              value={amount}
              onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
              placeholder="0"
              placeholderTextColor={C.muted}
              keyboardType="decimal-pad"
              style={st.amountInput}
              autoFocus
            />
            <Pressable onPress={() => setAmount(String(Math.floor(available)))} style={st.maxBtn}>
              <Text style={st.maxText}>Max</Text>
            </Pressable>
          </View>
          {tooLow || tooHigh ? (
            <Text style={[st.sheetSub, {color: C.red}]}>
              {tooHigh ? `You can request up to ${inr(available)}` : `Minimum payout is ${inr(minPayout)}`}
            </Text>
          ) : tdsPercent > 0 && value > 0 ? (
            <Text style={st.sheetSub}>
              TDS {tdsPercent}% ({inr(tds, {decimals: true})}) — you get about {inr(value - tds, {decimals: true})}
            </Text>
          ) : minPayout > 0 ? (
            <Text style={st.sheetSub}>Minimum payout {inr(minPayout)}</Text>
          ) : null}

          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Note for admin (optional) — e.g. UPI ID"
            placeholderTextColor={C.muted}
            style={st.note}
            maxLength={300}
            multiline
          />
          <Btn label="Send request" onPress={submit} loading={isPending} style={{marginTop: 16}} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const st = StyleSheet.create({
  balance: {backgroundColor: C.ink, borderRadius: 22, padding: 20, overflow: 'hidden'},
  glow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: tint(BRAND, 0.45),
    top: -120,
    right: -80,
  },
  balLabel: {fontFamily: F.semibold, fontSize: 14, color: 'rgba(255,255,255,0.7)'},
  balAmount: {fontFamily: F.bold, fontSize: 36, color: C.white, marginTop: 4},
  balRow: {flexDirection: 'row', gap: 12, marginTop: 16},
  balNote: {fontFamily: F.medium, fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 14},
  miniLabel: {fontFamily: F.medium, fontSize: 12, color: 'rgba(255,255,255,0.6)'},
  miniValue: {fontFamily: F.bold, fontSize: 16, color: C.white, marginTop: 2},
  withdraw: {
    marginTop: 16,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  withdrawText: {fontFamily: F.bold, fontSize: 15, color: BRAND},
  grid: {flexDirection: 'row', gap: 10},
  hint: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 10, lineHeight: 19},
  item: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14},
  dot: {width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  rowTitle: {fontFamily: F.bold, fontSize: 15, color: C.ink},
  rowSub: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 2, lineHeight: 18},
  rowDate: {fontFamily: F.medium, fontSize: 12, color: C.muted, marginTop: 4},
  amount: {fontFamily: F.bold, fontSize: 16},
  reqRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12},
  sheet: {
    backgroundColor: C.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  sheetHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  sheetTitle: {fontFamily: F.bold, fontSize: 20, color: C.ink},
  sheetSub: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 6},
  amountBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: BRAND,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 62,
  },
  rupee: {fontFamily: F.bold, fontSize: 26, color: C.ink, marginRight: 6},
  amountInput: {flex: 1, fontFamily: F.bold, fontSize: 26, color: C.ink, padding: 0},
  maxBtn: {backgroundColor: tint(BRAND, 0.1), borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6},
  maxText: {fontFamily: F.bold, fontSize: 13, color: BRAND},
  note: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
    fontFamily: F.medium,
    fontSize: 14,
    color: C.ink,
    textAlignVertical: 'top',
  },
});

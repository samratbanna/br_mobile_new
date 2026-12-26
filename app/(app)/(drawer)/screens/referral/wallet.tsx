import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Clock,
  Landmark,
  RotateCcw,
  Wallet as WalletIcon,
  X,
} from 'lucide-react-native';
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
import {Press, Button, Card, EmptyState, IconButton, InkHeader, Screen, SectionHeader, T} from '~/components/ds';
import {BottomSheet, KeyboardScrollView} from '~/components/ds/keyboard';
import {fonts, palette, radius, tones} from '~/lib/theme';
import {BankAccount, bankShortName} from '~/lib/bankAccount';
import {BankAccountCard} from '~/components/referral/BankAccountCard';
import {Chips, errorText, inr, ListFooter, Pill, shortDate, StatTile} from '~/components/referral/ui';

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
  const router = useRouter();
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
  const back = () => router.back();

  if (wallet.isLoading) {
    return (
      <Screen header={<InkHeader title="Wallet" onBack={back} />}>
        <CommonLoader />
      </Screen>
    );
  }

  // Home menu se sab khol sakte hain — add-on band (403) / referral nahi (404) ho to ₹0 wala wallet na dikhe
  const walletOff = [403, 404].includes((wallet.error as any)?.status);
  if (walletOff || wallet.data?.enabled === false) {
    return (
      <Screen header={<InkHeader title="Wallet" onBack={back} />}>
        <EmptyState icon={WalletIcon} title="No wallet yet" subtitle="Ask your admin to add you as a referral partner." />
      </Screen>
    );
  }

  const canWithdraw = Number(w.available) > 0;
  // Payout sirf verified bank account pe. `undefined` = purana backend (bank feature nahi) — tab koi rok nahi.
  const bank: BankAccount | null | undefined = data.bank;
  const bankPending = bank?.status === 'PENDING';
  const needsBank = bank === null || bank?.status === 'REJECTED';
  const openBank = () => router.push('/screens/referral/bank');

  const header = (
    <View>
      {/* Balance — dark header */}
      <InkHeader title="Wallet" onBack={back}>
        <T variant="caption" color={palette.inkMuted} style={{marginTop: 20, fontSize: 13}}>
          Available balance
        </T>
        <Text style={st.balAmount} numberOfLines={1} adjustsFontSizeToFit>
          {inr(w.available, {decimals: true})}
        </Text>
        <View style={st.balRow}>
          <Mini label="In wallet" value={inr(w.balance)} />
          <Mini label="Requested" value={inr(w.pending)} />
          <Mini label="Paid out" value={inr(w.paid)} />
        </View>
        {settings.allowPayoutRequests === false ? (
          <Text style={st.balNote}>Payouts are handled by your admin.</Text>
        ) : needsBank ? (
          <Press
            accessibilityRole="button"
            onPress={openBank}
            style={({pressed}) => [st.withdraw, pressed && {opacity: 0.85}]}>
            <Landmark size={18} color={palette.onHighlight} strokeWidth={2.4} />
            <Text style={st.withdrawText}>{bank ? 'Correct bank details' : 'Add bank account'}</Text>
          </Press>
        ) : bankPending ? (
          <View style={[st.withdraw, {opacity: 0.5}]}>
            <Clock size={18} color={palette.onHighlight} strokeWidth={2.4} />
            <Text style={st.withdrawText}>Bank verification in process</Text>
          </View>
        ) : (
          <Press
            accessibilityRole="button"
            accessibilityState={{disabled: !canWithdraw}}
            onPress={() => setWithdraw(true)}
            disabled={!canWithdraw}
            style={({pressed}) => [st.withdraw, !canWithdraw && {opacity: 0.5}, pressed && {opacity: 0.85}]}>
            <ArrowUpRight size={18} color={palette.onHighlight} strokeWidth={2.4} />
            <Text style={st.withdrawText}>Request payout</Text>
          </Press>
        )}
      </InkHeader>

      <View style={{paddingHorizontal: 16, paddingTop: 16}}>
        {pendingRequests.length ? (
          <View style={st.notice}>
            <View style={[st.dot, {backgroundColor: palette.surface}]}>
              <Clock size={18} color={tones.warn.fg} />
            </View>
            <View style={{flex: 1}}>
              <Text style={[st.rowTitle, {color: tones.warn.fg}]}>
                {pendingRequests.length === 1
                  ? `Payout of ${inr(pendingRequests[0].amount)} requested`
                  : `${pendingRequests.length} payout requests pending`}
              </Text>
              <Text style={[st.rowSub, {color: tones.warn.fg}]}>Waiting for admin approval</Text>
            </View>
          </View>
        ) : null}

        {bank !== undefined ? (
          <View style={{marginTop: pendingRequests.length ? 12 : 0}}>
            <BankAccountCard bank={bank} onPress={openBank} />
          </View>
        ) : null}

        <SectionHeader
          title="Performance"
          style={{marginTop: pendingRequests.length || bank !== undefined ? 22 : 6, marginBottom: 10}}
        />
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

        <SectionHeader title="History" style={{marginTop: 24, marginBottom: 10}} />
        <Chips options={TABS} value={tab} onChange={setTab} />
        {tab === 'DUES' ? (
          <Text style={st.hint}>
            Share on EMIs still to be paid by the buyer — {inr(dueTotals.due)} pending
            {Number(dueTotals.overdue) > 0 ? `, ${inr(dueTotals.overdue)} overdue` : ''}. It moves to your
            wallet as each EMI is paid.
          </Text>
        ) : null}
        {tab === 'PAYOUT' && (w.payoutRequests || []).length ? (
          <Card style={{marginTop: 12, paddingVertical: 8}}>
            <Text style={[st.rowTitle, {paddingTop: 6, paddingBottom: 4}]}>Your requests</Text>
            {(w.payoutRequests || []).slice(0, 10).map((r: any, i: number) => (
              <View key={String(r._id || i)} style={[st.reqRow, i > 0 && {borderTopWidth: 1, borderTopColor: palette.line}]}>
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
        <View style={{height: 12}} />
      </View>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || r?.key || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{paddingBottom: 40}}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <View style={{paddingHorizontal: 16}}>{tab === 'DUES' ? <DueRow r={item} /> : <TxnRow t={item} />}</View>
        )}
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
            <ActivityIndicator color={palette.primaryText} style={{marginTop: 24}} />
          ) : (
            <EmptyState
              icon={WalletIcon}
              title={tab === 'DUES' ? 'No EMI dues' : 'Nothing here yet'}
              subtitle={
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
        bank={bank}
      />
    </Screen>
  );
}

const Mini = ({label, value}: {label: string; value: string}) => (
  <View style={{flex: 1, minWidth: 0}}>
    <Text style={st.miniLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={st.miniValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const TxnRow = ({t}: {t: any}) => {
  const earning = t.type === 'EARNING';
  const refund = t.type === 'REFUND';
  const tone = earning ? tones.success : refund ? tones.danger : tones.neutral;
  const color = earning ? tones.success.fg : refund ? tones.danger.fg : palette.text;
  const Icon = earning ? ArrowDownLeft : refund ? RotateCcw : ArrowUpRight;
  return (
    <Card style={st.item}>
      <View style={[st.dot, {backgroundColor: earning || refund ? tone.bg : palette.field}]}>
        <Icon size={18} color={earning || refund ? tone.fg : palette.body} />
      </View>
      <View style={{flex: 1, minWidth: 0}}>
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

const DueRow = ({r}: {r: any}) => {
  const overdue = r.status === 'OVERDUE';
  return (
    <Card style={st.item}>
      <View style={[st.dot, {backgroundColor: overdue ? tones.danger.bg : tones.info.bg}]}>
        <CalendarClock size={18} color={overdue ? tones.danger.fg : tones.info.fg} />
      </View>
      <View style={{flex: 1, minWidth: 0}}>
        <Text style={st.rowTitle} numberOfLines={1}>
          {r.item}
        </Text>
        <Text style={st.rowSub} numberOfLines={1}>
          {r.buyer?.name ? `${r.buyer.name} · ` : ''}
          {r.emi}
        </Text>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6}}>
          <Pill label={DUE_LABEL[r.status] || r.status} tone={DUE_TONE[r.status] || 'grey'} />
          <Text style={[st.rowDate, {marginTop: 0}]}>Due {shortDate(r.dueDate)}</Text>
        </View>
      </View>
      <View style={{alignItems: 'flex-end'}}>
        <Text style={[st.amount, {color: tones.info.fg}]}>{inr(r.pending, {decimals: true})}</Text>
        <Text style={st.rowDate}>of {inr(r.expected)}</Text>
      </View>
    </Card>
  );
};

const WithdrawSheet = ({
  visible,
  onClose,
  available,
  minPayout,
  tdsPercent,
  bank,
}: {
  visible: boolean;
  onClose: () => void;
  available: number;
  minPayout: number;
  tdsPercent: number;
  bank?: BankAccount | null;
}) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const insets = useSafeAreaInsets();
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
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={[st.sheet, {paddingBottom: Math.max(insets.bottom + 12, 34)}]}>
        <View style={st.grabber} />
        <View style={st.sheetHead}>
          <Text style={st.sheetTitle}>Request payout</Text>
          <IconButton icon={X} label="Close" onPress={onClose} size={44} />
        </View>
        <KeyboardScrollView style={{flexGrow: 0, flexShrink: 1}}>
          <Text style={st.sheetSub}>Available: {inr(available, {decimals: true})}</Text>
          {bank ? <Text style={st.sheetSub}>Sent to {bankShortName(bank)}</Text> : null}

          <View style={st.amountBox}>
            <Text style={st.rupee}>₹</Text>
            <TextInput
              value={amount}
              onChangeText={t => setAmount(t.replace(/[^0-9.]/g, ''))}
              placeholder="0"
              placeholderTextColor={palette.faint}
              keyboardType="decimal-pad"
              style={st.amountInput}
              autoFocus
            />
            <Press
              accessibilityRole="button"
              accessibilityLabel="Use maximum amount"
              onPress={() => setAmount(String(Math.floor(available)))}
              style={st.maxBtn}>
              <Text style={st.maxText}>Max</Text>
            </Press>
          </View>
          {tooLow || tooHigh ? (
            <Text style={[st.sheetSub, {color: tones.danger.fg}]}>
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
            placeholder={bank ? 'Note for admin (optional)' : 'Note for admin (optional) — e.g. UPI ID'}
            placeholderTextColor={palette.faint}
            style={st.note}
            maxLength={300}
            multiline
          />
        </KeyboardScrollView>
        <Button label="Send request" icon={ArrowUpRight} onPress={submit} loading={isPending} style={{marginTop: 18}} />
      </View>
    </BottomSheet>
  );
};

const st = StyleSheet.create({
  balAmount: {fontFamily: fonts.extrabold, fontSize: 40, letterSpacing: -1, color: '#fff', marginTop: 4},
  balRow: {flexDirection: 'row', gap: 12, marginTop: 16},
  balNote: {fontFamily: fonts.medium, fontSize: 13, color: palette.inkMuted, marginTop: 16},
  miniLabel: {fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted},
  miniValue: {fontFamily: fonts.extrabold, fontSize: 16, color: '#fff', marginTop: 3},
  withdraw: {
    marginTop: 18,
    height: 52,
    borderRadius: 16,
    backgroundColor: palette.highlight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  withdrawText: {fontFamily: fonts.extrabold, fontSize: 15, color: palette.onHighlight},
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: tones.warn.bg,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  grid: {flexDirection: 'row', gap: 10},
  hint: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted, marginTop: 10, lineHeight: 19},
  item: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14},
  dot: {width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  rowTitle: {fontFamily: fonts.bold, fontSize: 14, color: palette.text},
  rowSub: {fontFamily: fonts.medium, fontSize: 12, color: palette.muted, marginTop: 2, lineHeight: 17},
  rowDate: {fontFamily: fonts.semibold, fontSize: 12, color: palette.faint, marginTop: 4},
  amount: {fontFamily: fonts.extrabold, fontSize: 15},
  reqRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12},
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingTop: 10,
    flexShrink: 1,
    maxHeight: '92%',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  sheetHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  sheetTitle: {fontFamily: fonts.extrabold, fontSize: 20, color: palette.text},
  sheetSub: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted, marginTop: 6},
  amountBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.primary,
    backgroundColor: palette.field,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 64,
  },
  rupee: {fontFamily: fonts.extrabold, fontSize: 26, color: palette.text, marginRight: 6},
  amountInput: {flex: 1, fontFamily: fonts.extrabold, fontSize: 26, color: palette.text, padding: 0},
  maxBtn: {
    backgroundColor: palette.primarySoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 36,
    justifyContent: 'center',
  },
  maxText: {fontFamily: fonts.extrabold, fontSize: 13, color: palette.primaryText},
  note: {
    marginTop: 14,
    backgroundColor: palette.field,
    borderRadius: radius.md,
    padding: 14,
    minHeight: 72,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: palette.text,
    textAlignVertical: 'top',
  },
});

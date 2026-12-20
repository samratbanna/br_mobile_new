import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import Modal from 'react-native-modal';
import {ArrowRight, Check, ChevronDown, Plus, Search, UserPlus, Users, X} from 'lucide-react-native';
import Header from '../header';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {NewLead, useAddMyLead, useMyLeads, useReferralMe, useSetMyLeadStatus} from '~/services/referral.service';
import {ShareLinkCard} from '~/components/referral/ShareLinkCard';
import {
  Avatar,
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
  shortDate,
  tint,
} from '~/components/referral/ui';

type Filter = 'ALL' | 'OPEN' | 'CONVERTED' | 'LOST';

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'New',
  RINGING: 'Calling',
  NON_CONTACTABLE: 'Not reachable',
  FOLLOWUP: 'Follow up',
  DONE: 'Registered',
  MEETING_SCHEDULED: 'Meeting set',
  DEMO_SCHEDULED: 'Demo set',
  DEMO_DONE: 'Demo done',
  IN_PROCESS: 'In process',
  CONVERTED: 'Converted',
  NOT_INTERESTED: 'Not interested',
  REJECTED: 'Rejected',
  DUPLICATE: 'Duplicate',
  WRONG_NO: 'Wrong number',
};

const statusLabel = (s: string) =>
  STATUS_LABEL[s] ||
  String(s || 'New')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());

const LOST = ['NOT_INTERESTED', 'REJECTED', 'WRONG_NO', 'DUPLICATE', 'NON_CONTACTABLE'];

const statusTone = (s: string): any => {
  if (s === 'CONVERTED' || s === 'DONE') return 'green';
  if (LOST.includes(s)) return 'red';
  if (s === 'PENDING') return 'blue';
  return 'amber';
};

/** Referral jo status laga sakta hai — CONVERTED / DONE nahi */
const SETTABLE = [
  'PENDING',
  'RINGING',
  'NON_CONTACTABLE',
  'FOLLOWUP',
  'MEETING_SCHEDULED',
  'DEMO_SCHEDULED',
  'DEMO_DONE',
  'IN_PROCESS',
  'NOT_INTERESTED',
  'REJECTED',
  'DUPLICATE',
  'WRONG_NO',
];

/** Converted / registered lead ka status referral nahi badal sakta */
const isLocked = (l: any) => l?.status === 'CONVERTED' || l?.status === 'DONE' || !!l?.convertedTo;

const CONVERTED_AS: Record<string, string> = {STUDENT: 'Student', SCHOOL: 'School', CLIENT: 'Client'};

/** Meri leads — link se aayi + khud daali. Status, kya bani, kitna share */
export default function ReferralLeads() {
  const params = useLocalSearchParams<{add?: string}>();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(params?.add === '1');
  const [statusFor, setStatusFor] = useState<any>(null);
  const me = useReferralMe();
  const leads = useMyLeads(filter, query);

  // search — thoda ruk ke
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const rows = useMemo(() => (leads.data?.pages || []).flatMap((p: any) => p?.docs || []), [leads.data]);
  const summary = leads.data?.pages?.[0]?.summary;
  const [counts, setCounts] = useState<any>(null);
  // counts "All" filter pe hi sahi aate hain — wahi yaad rakho
  useEffect(() => {
    if (summary) setCounts(summary);
  }, [summary]);

  const header = (
    <View>
      {counts ? (
        <View style={st.summary}>
          <SumCell label="Leads" value={String(counts.total ?? 0)} />
          <View style={st.sumDivider} />
          <SumCell label="Converted" value={String(counts.converted ?? 0)} color={C.green} />
          <View style={st.sumDivider} />
          <SumCell label="Earned" value={inr(counts.earned)} color={BRAND} />
        </View>
      ) : null}

      <View style={st.searchBox}>
        <Search size={18} color={C.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name"
          placeholderTextColor={C.muted}
          style={st.searchInput}
          returnKeyType="search"
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <X size={16} color={C.muted} />
          </Pressable>
        ) : null}
      </View>

      <Chips
        style={{marginTop: 12}}
        value={filter}
        onChange={setFilter}
        options={[
          {key: 'ALL', label: 'All', count: counts?.total},
          {key: 'OPEN', label: 'Open', count: counts?.open},
          {key: 'CONVERTED', label: 'Converted', count: counts?.converted},
          {key: 'LOST', label: 'Lost', count: counts?.lost},
        ]}
      />
      <View style={{height: 12}} />
    </View>
  );

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: C.page}} edges={['top']}>
      <Header title="My leads" />
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{padding: 16, paddingBottom: 110}}
        renderItem={({item}) => <LeadRow l={item} onStatus={() => setStatusFor(item)} />}
        ItemSeparatorComponent={() => <View style={{height: 8}} />}
        onEndReached={() => leads.hasNextPage && !leads.isFetchingNextPage && leads.fetchNextPage()}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={leads.isRefetching} onRefresh={leads.refetch} />}
        ListEmptyComponent={
          leads.isLoading ? (
            <ActivityIndicator color={BRAND} style={{marginTop: 24}} />
          ) : query || filter !== 'ALL' ? (
            <Empty icon={<Search size={28} color={BRAND} />} title="No matching leads" />
          ) : (
            <View>
              <Empty
                icon={<Users size={28} color={BRAND} />}
                title="No leads yet"
                text="Share your lead link — everyone who fills it shows up here."
              />
              {me.data?.enabled ? <ShareLinkCard me={me.data} compact /> : null}
            </View>
          )
        }
        ListFooterComponent={
          <ListFooter loading={leads.isFetchingNextPage} done={!leads.hasNextPage} count={rows.length} />
        }
      />

      <Pressable onPress={() => setAdding(true)} style={({pressed}) => [st.fab, pressed && {opacity: 0.9}]}>
        <Plus size={20} color={C.white} />
        <Text style={st.fabText}>Add lead</Text>
      </Pressable>

      <AddLeadSheet visible={adding} onClose={() => setAdding(false)} />
      <StatusSheet lead={statusFor} onClose={() => setStatusFor(null)} />
    </SafeAreaView>
  );
}

const SumCell = ({label, value, color}: {label: string; value: string; color?: string}) => (
  <View style={{flex: 1, alignItems: 'center'}}>
    <Text style={[st.sumValue, color ? {color} : null]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={st.sumLabel}>{label}</Text>
  </View>
);

const LeadRow = ({l, onStatus}: {l: any; onStatus: () => void}) => {
  const conv = l.convertedTo;
  const locked = isLocked(l);
  return (
    <Card style={{padding: 14}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Avatar name={l.name || l.schoolName} size={42} />
        <View style={{flex: 1}}>
          <Text style={st.name} numberOfLines={1}>
            {l.name || l.schoolName || 'Lead'}
          </Text>
          <Text style={st.sub} numberOfLines={1}>
            {[l.contact, l.schoolName && l.name ? l.schoolName : null].filter(Boolean).join(' · ') || '—'}
          </Text>
        </View>
        {locked ? (
          <Pill label={statusLabel(l.status)} tone={statusTone(l.status)} />
        ) : (
          <Pressable onPress={onStatus} hitSlop={8} style={st.statusBtn}>
            <Pill label={statusLabel(l.status)} tone={statusTone(l.status)} />
            <ChevronDown size={16} color={C.body} />
          </Pressable>
        )}
      </View>

      {conv ? (
        <View style={st.conv}>
          <View style={{flex: 1}}>
            <Text style={st.convLabel}>
              Joined as {CONVERTED_AS[conv.type] || conv.type}
              {conv.at ? ` · ${shortDate(conv.at)}` : ''}
            </Text>
            <Text style={st.convItem} numberOfLines={1}>
              {conv.item?.name || conv.name || '—'}
            </Text>
          </View>
          <View style={{alignItems: 'flex-end'}}>
            <Text style={st.convLabel}>Your share</Text>
            <Text style={st.earned}>{l.earned === null || l.earned === undefined ? '—' : inr(l.earned, {decimals: true})}</Text>
          </View>
        </View>
      ) : (
        <Text style={st.date}>Added {shortDate(l.createdAt)}</Text>
      )}
    </Card>
  );
};

/** Status badlo — bottom sheet, ek tap me save */
const StatusSheet = ({lead, onClose}: {lead: any; onClose: () => void}) => {
  const {mutate, isPending, variables} = useSetMyLeadStatus();
  const current = lead?.status || 'PENDING';
  const pick = (status: string) => {
    if (!lead || status === current) return onClose();
    mutate(
      {id: String(lead._id), status},
      {
        onSuccess: () => {
          showSuccessToast('Status updated', statusLabel(status));
          onClose();
        },
        onError: (e: any) => showErrorToast(errorText(e, 'Could not update status')),
      },
    );
  };
  return (
    <Modal
      isVisible={!!lead}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={{margin: 0, justifyContent: 'flex-end'}}>
      <View style={st.sheet}>
        <View style={st.sheetHead}>
          <View style={{flex: 1}}>
            <Text style={st.sheetTitle}>Change status</Text>
            <Text style={st.sub} numberOfLines={1}>
              {lead?.name || lead?.schoolName || 'Lead'}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10}>
            <X size={22} color={C.body} />
          </Pressable>
        </View>
        <ScrollView style={{maxHeight: 440}}>
          {SETTABLE.map(s => {
            const on = s === current;
            const saving = isPending && variables?.status === s;
            return (
              <Pressable
                key={s}
                disabled={isPending}
                onPress={() => pick(s)}
                style={({pressed}) => [st.statusRow, on && {backgroundColor: tint(BRAND, 0.08)}, pressed && {opacity: 0.8}]}>
                <Text style={[st.statusText, on && {color: BRAND}]}>{statusLabel(s)}</Text>
                {saving ? <ActivityIndicator size="small" color={BRAND} /> : on ? <Check size={18} color={BRAND} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={[st.sub, {marginTop: 12}]}>Conversion is done by your team.</Text>
      </View>
    </Modal>
  );
};

const LEAD_FOR: {key: NewLead['leadFor']; label: string}[] = [
  {key: 'STUDENT', label: 'Student'},
  {key: 'SCHOOL', label: 'School'},
  {key: 'CLIENT', label: 'Product'},
];

const emptyForm: NewLead = {name: '', contact: '', email: '', leadFor: '', schoolName: '', city: '', note: ''};

const AddLeadSheet = ({visible, onClose}: {visible: boolean; onClose: () => void}) => {
  const [form, setForm] = useState<NewLead>(emptyForm);
  const {mutate, isPending} = useAddMyLead();
  const set = (k: keyof NewLead) => (v: string) => setForm(f => ({...f, [k]: v}));

  const submit = () => {
    const name = form.name.trim();
    const contact = form.contact.replace(/\D/g, '').slice(-10);
    if (!name) return showErrorToast('Enter a name');
    if (contact.length !== 10) return showErrorToast('Enter a 10 digit mobile number');
    mutate(
      {...form, name, contact},
      {
        onSuccess: (res: any) => {
          if (res?.isDuplicate) showSuccessToast('Lead already exists', 'Our team already has this number');
          else showSuccessToast('Lead added', 'Our team will reach out soon');
          setForm(emptyForm);
          onClose();
        },
        onError: (e: any) => showErrorToast(errorText(e, 'Could not add lead')),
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
            <View style={st.sheetIcon}>
              <UserPlus size={18} color={BRAND} />
            </View>
            <View style={{flex: 1}}>
              <Text style={st.sheetTitle}>Add a lead</Text>
              <Text style={st.sub}>It goes to your team and counts as yours.</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={C.body} />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight: 460}}>
            <Field label="Full name *" value={form.name} onChange={set('name')} placeholder="e.g. Rahul Sharma" />
            <Field
              label="Mobile number *"
              value={form.contact}
              onChange={t => set('contact')(t.replace(/[^0-9]/g, '').slice(0, 10))}
              placeholder="10 digit number"
              keyboardType="phone-pad"
            />
            <Text style={st.fieldLabel}>Interested in</Text>
            <View style={{flexDirection: 'row', gap: 8}}>
              {LEAD_FOR.map(o => {
                const on = form.leadFor === o.key;
                return (
                  <Pressable
                    key={o.key}
                    onPress={() => set('leadFor')(on ? '' : (o.key as string))}
                    style={[st.seg, on && {borderColor: BRAND, backgroundColor: tint(BRAND, 0.08)}]}>
                    <Text style={[st.segText, on && {color: BRAND}]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {form.leadFor === 'SCHOOL' ? (
              <Field label="School name" value={form.schoolName || ''} onChange={set('schoolName')} placeholder="School name" />
            ) : null}
            <Field
              label="Email"
              value={form.email || ''}
              onChange={set('email')}
              placeholder="Optional"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Field label="City" value={form.city || ''} onChange={set('city')} placeholder="Optional" />
            <Field
              label="Note"
              value={form.note || ''}
              onChange={set('note')}
              placeholder="Anything the team should know"
              multiline
            />
          </ScrollView>

          <Btn
            label="Add lead"
            onPress={submit}
            loading={isPending}
            icon={<ArrowRight size={18} color={C.white} />}
            style={{marginTop: 16}}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const Field = ({
  label,
  value,
  onChange,
  multiline,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (t: string) => void;
  multiline?: boolean;
  [k: string]: any;
}) => (
  <View>
    <Text style={st.fieldLabel}>{label}</Text>
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholderTextColor={C.muted}
      style={[st.input, multiline && {height: 76, paddingTop: 12, textAlignVertical: 'top'}]}
      multiline={multiline}
      {...rest}
    />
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
  sumDivider: {width: 1, height: 32, backgroundColor: C.line},
  sumValue: {fontFamily: F.bold, fontSize: 22, color: C.ink},
  sumLabel: {fontFamily: F.medium, fontSize: 12, color: C.body, marginTop: 2},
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
  date: {fontFamily: F.medium, fontSize: 12, color: C.muted, marginTop: 10, marginLeft: 54},
  conv: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: C.greenBg,
    borderRadius: 12,
    padding: 12,
  },
  convLabel: {fontFamily: F.medium, fontSize: 12, color: '#027A48'},
  convItem: {fontFamily: F.bold, fontSize: 14, color: C.ink, marginTop: 2},
  earned: {fontFamily: F.bold, fontSize: 16, color: '#027A48', marginTop: 2},
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 28,
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    backgroundColor: BRAND,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: BRAND,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 6},
    elevation: 6,
  },
  fabText: {fontFamily: F.bold, fontSize: 15, color: C.white},
  sheet: {
    backgroundColor: C.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  sheetHead: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6},
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: tint(BRAND, 0.1),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {fontFamily: F.bold, fontSize: 20, color: C.ink},
  fieldLabel: {fontFamily: F.semibold, fontSize: 13, color: C.ink, marginTop: 14, marginBottom: 6},
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: F.medium,
    fontSize: 15,
    color: C.ink,
    backgroundColor: C.soft,
  },
  seg: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: {fontFamily: F.semibold, fontSize: 14, color: C.body},
  statusBtn: {flexDirection: 'row', alignItems: 'center', gap: 4},
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusText: {fontFamily: F.semibold, fontSize: 15, color: C.ink},
});

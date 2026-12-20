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
import {useLocalSearchParams, useRouter} from 'expo-router';
import Modal from 'react-native-modal';
import {ArrowRight, Check, ChevronDown, Plus, Search, UserPlus, Users, X} from 'lucide-react-native';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {NewLead, useAddMyLead, useMyLeads, useReferralMe, useSetMyLeadStatus} from '~/services/referral.service';
import {ShareLinkCard} from '~/components/referral/ShareLinkCard';
import {Press, Avatar, Button, Card, EmptyState, IconButton, IconTile, InkHeader, Pill, Screen} from '~/components/ds';
import {fonts, leadStatusMeta, palette, radius, shadows, tones, ToneName} from '~/lib/theme';
import {Chips, errorText, inr, ListFooter, shortDate} from '~/components/referral/ui';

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

/** Pill colour — app-wide lead status tones (same as Leads tab / dashboard) */
const statusTone = (s: string): ToneName => (s === 'DEMO_DONE' ? 'warn' : leadStatusMeta(s).tone);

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
  const router = useRouter();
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
      <InkHeader title="My leads" onBack={() => router.back()} overlap={30}>
        {counts ? (
          <View style={{flexDirection: 'row', gap: 12, marginTop: 20}}>
            <SumCell label="Leads" value={String(counts.total ?? 0)} />
            <SumCell label="Converted" value={String(counts.converted ?? 0)} />
            <SumCell label="Earned" value={inr(counts.earned)} accent />
          </View>
        ) : null}
      </InkHeader>

      <View style={{paddingHorizontal: 16, marginTop: -30}}>
        <View style={st.searchBox}>
          <Search size={18} color={palette.faint} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name"
            placeholderTextColor={palette.faint}
            style={st.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <Press accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} hitSlop={12}>
              <X size={16} color={palette.muted} />
            </Press>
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
      </View>
      <View style={{height: 12}} />
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={rows}
        keyExtractor={(r: any, i) => String(r?._id || i)}
        ListHeaderComponent={header}
        contentContainerStyle={{paddingBottom: 110}}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <View style={{paddingHorizontal: 16}}>
            <LeadRow l={item} onStatus={() => setStatusFor(item)} />
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{height: 10}} />}
        onEndReached={() => leads.hasNextPage && !leads.isFetchingNextPage && leads.fetchNextPage()}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={leads.isRefetching} onRefresh={leads.refetch} />}
        ListEmptyComponent={
          leads.isLoading ? (
            <ActivityIndicator color={palette.primaryText} style={{marginTop: 24}} />
          ) : query || filter !== 'ALL' ? (
            <EmptyState icon={Search} title="No matching leads" />
          ) : (
            <View style={{paddingHorizontal: 16}}>
              <EmptyState
                icon={Users}
                title="No leads yet"
                subtitle="Share your lead link — everyone who fills it shows up here."
              />
              {me.data?.enabled ? <ShareLinkCard me={me.data} compact /> : null}
            </View>
          )
        }
        ListFooterComponent={
          <ListFooter loading={leads.isFetchingNextPage} done={!leads.hasNextPage} count={rows.length} />
        }
      />

      <Press
        accessibilityRole="button"
        accessibilityLabel="Add lead"
        onPress={() => setAdding(true)}
        style={({pressed}) => [st.fab, pressed && {opacity: 0.9}]}>
        <Plus size={20} color={palette.onHighlight} strokeWidth={2.4} />
        <Text style={st.fabText}>Add lead</Text>
      </Press>

      <AddLeadSheet visible={adding} onClose={() => setAdding(false)} />
      <StatusSheet lead={statusFor} onClose={() => setStatusFor(null)} />
    </Screen>
  );
}

const SumCell = ({label, value, accent}: {label: string; value: string; accent?: boolean}) => (
  <View style={{flex: 1, minWidth: 0}}>
    <Text style={st.sumLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text style={[st.sumValue, accent && {color: palette.highlight}]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const LeadRow = ({l, onStatus}: {l: any; onStatus: () => void}) => {
  const conv = l.convertedTo;
  const locked = isLocked(l);
  return (
    <Card style={{padding: 16}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Avatar name={l.name || l.schoolName} size={42} />
        <View style={{flex: 1, minWidth: 0}}>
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
          <Press
            accessibilityRole="button"
            accessibilityLabel={`Change status, currently ${statusLabel(l.status)}`}
            onPress={onStatus}
            hitSlop={10}
            style={st.statusBtn}>
            <Pill label={statusLabel(l.status)} tone={statusTone(l.status)} />
            <ChevronDown size={16} color={palette.muted} />
          </Press>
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
        <View style={st.grabber} />
        <View style={st.sheetHead}>
          <View style={{flex: 1}}>
            <Text style={st.sheetTitle}>Change status</Text>
            <Text style={st.sub} numberOfLines={1}>
              {lead?.name || lead?.schoolName || 'Lead'}
            </Text>
          </View>
          <IconButton icon={X} label="Close" onPress={onClose} size={44} />
        </View>
        <ScrollView style={{maxHeight: 440}}>
          {SETTABLE.map(s => {
            const on = s === current;
            const saving = isPending && variables?.status === s;
            return (
              <Press
                key={s}
                disabled={isPending}
                onPress={() => pick(s)}
                accessibilityRole="button"
                accessibilityState={{selected: on, busy: saving}}
                style={({pressed}) => [st.statusRow, on && {backgroundColor: palette.primarySoft, borderColor: palette.primary}, pressed && {opacity: 0.8}]}>
                <View style={[st.statusDot, {backgroundColor: tones[statusTone(s)].solid}]} />
                <Text style={[st.statusText, on && {color: palette.primaryText, fontFamily: fonts.extrabold}]}>{statusLabel(s)}</Text>
                {saving ? (
                  <ActivityIndicator size="small" color={palette.primaryText} />
                ) : on ? (
                  <Check size={18} color={palette.primaryText} strokeWidth={2.4} />
                ) : null}
              </Press>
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
          <View style={st.grabber} />
          <View style={st.sheetHead}>
            <IconTile icon={UserPlus} tone="success" size={44} />
            <View style={{flex: 1}}>
              <Text style={st.sheetTitle}>Add a lead</Text>
              <Text style={st.sub}>It goes to your team and counts as yours.</Text>
            </View>
            <IconButton icon={X} label="Close" onPress={onClose} size={44} />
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
                  <Press
                    key={o.key}
                    accessibilityRole="radio"
                    accessibilityState={{selected: on}}
                    onPress={() => set('leadFor')(on ? '' : (o.key as string))}
                    style={[st.seg, on && {backgroundColor: palette.ink}]}>
                    <Text style={[st.segText, on && {color: '#fff'}]}>{o.label}</Text>
                  </Press>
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

          <Button label="Add lead" onPress={submit} loading={isPending} icon={ArrowRight} style={{marginTop: 18}} />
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
      placeholderTextColor={palette.faint}
      style={[st.input, multiline && {height: 84, paddingTop: 14, textAlignVertical: 'top'}]}
      multiline={multiline}
      {...rest}
    />
  </View>
);

const st = StyleSheet.create({
  sumLabel: {fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted},
  sumValue: {fontFamily: fonts.extrabold, fontSize: 20, color: '#fff', marginTop: 3},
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
  name: {fontFamily: fonts.bold, fontSize: 15, color: palette.text},
  sub: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted, marginTop: 2},
  date: {fontFamily: fonts.semibold, fontSize: 12, color: palette.faint, marginTop: 10, marginLeft: 54},
  conv: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: tones.success.bg,
    borderRadius: 14,
    padding: 12,
  },
  convLabel: {fontFamily: fonts.semibold, fontSize: 12, color: tones.success.fg},
  convItem: {fontFamily: fonts.bold, fontSize: 14, color: palette.text, marginTop: 2},
  earned: {fontFamily: fonts.extrabold, fontSize: 16, color: tones.success.fg, marginTop: 2},
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    height: 56,
    borderRadius: 20,
    paddingHorizontal: 22,
    backgroundColor: palette.highlight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...shadows.raised,
  },
  fabText: {fontFamily: fonts.extrabold, fontSize: 15, color: palette.onHighlight},
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingTop: 10,
    paddingBottom: 34,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.border,
    marginBottom: 14,
  },
  sheetHead: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8},
  sheetTitle: {fontFamily: fonts.extrabold, fontSize: 20, color: palette.text},
  fieldLabel: {fontFamily: fonts.bold, fontSize: 13, color: palette.text, marginTop: 14, marginBottom: 6},
  input: {
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: palette.text,
    backgroundColor: palette.field,
  },
  seg: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    backgroundColor: palette.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: {fontFamily: fonts.semibold, fontSize: 14, color: palette.body},
  statusBtn: {flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44},
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "transparent",
    marginBottom: 4,
  },
  statusDot: {width: 10, height: 10, borderRadius: 5},
  statusText: {flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: palette.text},
});

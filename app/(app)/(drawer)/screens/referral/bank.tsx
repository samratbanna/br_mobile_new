import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {useRouter} from 'expo-router';
import {Clock, Landmark, Lock, LucideIcon, Pencil, ShieldCheck, XCircle} from 'lucide-react-native';
import {CommonLoader} from '~/components/commonLoader';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {Button, Card, EmptyState, InkHeader, Screen, SectionHeader} from '~/components/ds';
import {Choices, SelectInput} from '~/components/referral/LeadFormFields';
import {errorText, shortDate} from '~/components/referral/ui';
import {
  ACCOUNT_TYPES,
  accountTypeLabel,
  BankAccount,
  BankForm,
  cleanBankForm,
  CURRENCIES,
  toBankForm,
  validateBankForm,
} from '~/lib/bankAccount';
import {fonts, palette, radius, ToneName, tones} from '~/lib/theme';
import {useMyBank, useSaveMyBank} from '~/services/referral.service';

/**
 * Payout ka bank account — staff khud bhare, admin verify kare. Verify ke
 * baad sirf dekh sakte hain (badalna ho to admin "Unlock" kare).
 */
export default function ReferralBank() {
  const router = useRouter();
  const {data: bank, isLoading, isError, error, refetch} = useMyBank();
  const [editing, setEditing] = useState(false);
  const back = () => router.back();
  const header = <InkHeader title="Bank account" onBack={back} />;

  if (isLoading) {
    return (
      <Screen header={header}>
        <CommonLoader />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen header={header}>
        <EmptyState
          icon={Landmark}
          title="Couldn't load your bank account"
          subtitle={errorText(error, 'Check your internet and try again.')}
          action="Try again"
          onAction={() => refetch()}
        />
      </Screen>
    );
  }

  const locked = bank?.status === 'VERIFIED';
  const showForm = !locked && (editing || !bank || bank.status === 'REJECTED');

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{paddingBottom: 40}}>
          {header}
          <View style={{padding: 16, gap: 16}}>
            <StatusNotice bank={bank || null} />
            {bank && !showForm ? (
              <>
                <Details bank={bank} />
                {!locked ? (
                  <Button label="Edit details" icon={Pencil} variant="outline" onPress={() => setEditing(true)} />
                ) : null}
              </>
            ) : (
              // server pe details badlein to form naye se bhare; warna likha hua bana rahe
              <Form key={bank?.submittedAt || 'new'} bank={bank || null} onSaved={back} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const noticeOf = (bank: BankAccount | null): {icon: LucideIcon; tone: ToneName; title: string; text: string} => {
  if (!bank) {
    return {
      icon: ShieldCheck,
      tone: 'info',
      title: 'Your payouts are sent to this account',
      text: 'Your admin verifies the details. After that they cannot be changed, so please check them carefully.',
    };
  }
  switch (bank.status) {
    case 'VERIFIED':
      return {
        icon: Lock,
        tone: 'success',
        title: bank.verifiedAt ? `Verified on ${shortDate(bank.verifiedAt)}` : 'Verified',
        text: 'To change these details, contact your admin.',
      };
    case 'REJECTED':
      return {
        icon: XCircle,
        tone: 'danger',
        title: 'Your bank account was not verified',
        text: bank.rejectReason
          ? `Reason: ${bank.rejectReason}. Correct it and submit again.`
          : 'Correct the details and submit again.',
      };
    default:
      return {
        icon: Clock,
        tone: 'warn',
        title: 'Verification in process',
        text: 'You can request a payout once your admin verifies this account.',
      };
  }
};

const StatusNotice = ({bank}: {bank: BankAccount | null}) => {
  const {icon: Icon, tone, title, text} = noticeOf(bank);
  const t = tones[tone];
  return (
    <View style={[st.notice, {backgroundColor: t.bg}]}>
      <Icon size={20} color={t.fg} style={{marginTop: 1}} />
      <View style={{flex: 1}}>
        <Text style={[st.noticeTitle, {color: t.fg}]}>{title}</Text>
        <Text style={[st.noticeText, {color: t.fg}]}>{text}</Text>
      </View>
    </View>
  );
};

const Details = ({bank}: {bank: BankAccount}) => {
  const rows: [string, string | null][] = [
    ['Account holder', bank.accountHolderName],
    ['Account number', bank.accountNumber],
    ['Account type', accountTypeLabel(bank.accountType)],
    [bank.currency === 'INR' ? 'IFSC code' : 'IFSC / SWIFT code', bank.ifsc],
    ['Bank', bank.bankName],
    ['Branch', bank.branch],
    ['Currency', bank.currency],
    ['PAN', bank.pan],
    ['UPI ID', bank.upiId],
  ];
  return (
    <Card style={{paddingVertical: 6}}>
      {rows.map(([label, value], i) => (
        <View key={label} style={[st.row, i > 0 && {borderTopWidth: 1, borderTopColor: palette.line}]}>
          <Text style={st.rowLabel}>{label}</Text>
          <Text style={st.rowValue}>{value || '—'}</Text>
        </View>
      ))}
    </Card>
  );
};

const Form = ({bank, onSaved}: {bank: BankAccount | null; onSaved: () => void}) => {
  const [form, setForm] = useState<BankForm>(() => toBankForm(bank));
  const [tried, setTried] = useState(false);
  const {mutate, isPending} = useSaveMyBank();
  const isInr = form.currency === 'INR';
  // pehli baar submit dabane ke baad hi laal message, phir likhte-likhte hat-te hain
  const errors = tried ? validateBankForm(cleanBankForm(form)) : {};

  const set = (key: keyof BankForm) => (value: string) => setForm(prev => ({...prev, [key]: value}));

  const submit = () => {
    const clean = cleanBankForm(form);
    setForm(clean);
    setTried(true);
    const first = Object.values(validateBankForm(clean))[0];
    if (first) return showErrorToast(first);
    const {confirmAccountNumber: _confirm, ...body} = clean;
    mutate(body, {
      onSuccess: () => {
        showSuccessToast('Bank details submitted', 'Your admin will verify them soon');
        onSaved();
      },
      onError: (e: any) => showErrorToast(errorText(e, "Couldn't save bank details")),
    });
  };

  const input = (key: keyof BankForm, label: string, props: TextInputProps = {}, optional = false) => (
    <Field label={label} error={errors[key]} optional={optional}>
      <TextInput
        accessibilityLabel={label}
        value={form[key]}
        onChangeText={set(key)}
        // saaf kiya hua (bade akshar, bina space) field chhodne pe dikhe — likhte waqt nahi, cursor kood jaata hai
        onBlur={() => setForm(prev => ({...prev, [key]: cleanBankForm(prev)[key]}))}
        placeholderTextColor={palette.faint}
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        maxLength={120}
        {...props}
        style={[st.input, !!errors[key] && st.inputError]}
      />
    </Field>
  );

  const numberProps: TextInputProps = {
    keyboardType: isInr ? 'number-pad' : 'default',
    autoCapitalize: 'characters',
    maxLength: 42,
  };

  return (
    <>
      <Card>
        <SectionHeader title="Account" />
        {input('accountHolderName', 'Account holder name', {placeholder: 'Name as in bank', autoCapitalize: 'words'})}
        {input('accountNumber', 'Account number', numberProps)}
        {input('confirmAccountNumber', 'Confirm account number', {
          ...numberProps,
          placeholder: 'Type it again',
          contextMenuHidden: true, // paste nahi — dobara likhne se hi galti pakdi jaati hai
        })}
        <Field label="Account type">
          <Choices options={ACCOUNT_TYPES} selected={[form.accountType]} onPress={set('accountType')} />
        </Field>
      </Card>

      <Card>
        <SectionHeader title="Bank" />
        <Field label="Currency">
          <SelectInput
            label="Currency"
            value={form.currency}
            onChange={v => v && set('currency')(v)}
            options={CURRENCIES}
            placeholder="Select currency"
          />
        </Field>
        {input(
          'ifsc',
          isInr ? 'IFSC code' : 'IFSC / SWIFT code',
          {placeholder: isInr ? 'SBIN0001234' : undefined, autoCapitalize: 'characters', maxLength: 20},
          !isInr,
        )}
        {input('bankName', 'Bank name', {placeholder: 'State Bank of India', autoCapitalize: 'words'})}
        {input('branch', 'Branch', {placeholder: 'Connaught Place, New Delhi', autoCapitalize: 'words'})}
      </Card>

      <Card>
        <SectionHeader title="PAN and UPI" />
        {input('pan', 'PAN', {placeholder: 'ABCDE1234F', autoCapitalize: 'characters', maxLength: 14})}
        {input(
          'upiId',
          'UPI ID',
          {placeholder: 'name@okhdfc', autoCapitalize: 'none', keyboardType: 'email-address'},
          true,
        )}
      </Card>

      <Button label="Submit for verification" icon={ShieldCheck} onPress={submit} loading={isPending} />
    </>
  );
};

const Field = ({
  label,
  error,
  optional,
  children,
}: {
  label: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) => (
  <View>
    <Text style={st.label}>
      {label}
      {optional ? <Text style={st.optional}> (optional)</Text> : null}
    </Text>
    {children}
    {error ? <Text style={st.error}>{error}</Text> : null}
  </View>
);

const st = StyleSheet.create({
  notice: {flexDirection: 'row', gap: 12, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14},
  noticeTitle: {fontFamily: fonts.bold, fontSize: 14},
  noticeText: {fontFamily: fonts.medium, fontSize: 13, marginTop: 2, lineHeight: 19},
  row: {flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 12},
  rowLabel: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted},
  rowValue: {flex: 1, textAlign: 'right', fontFamily: fonts.bold, fontSize: 14, color: palette.text},
  label: {fontFamily: fonts.bold, fontSize: 13, color: palette.text, marginTop: 14, marginBottom: 6},
  optional: {fontFamily: fonts.medium, color: palette.muted},
  error: {fontFamily: fonts.medium, fontSize: 12, color: tones.danger.fg, marginTop: 5},
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.field,
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: palette.text,
    backgroundColor: palette.field,
  },
  inputError: {borderColor: tones.danger.solid},
});

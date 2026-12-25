import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {ChevronRight, Landmark} from 'lucide-react-native';
import {Card, IconTile, Pill} from '~/components/ds';
import {BANK_STATUS_META, BankAccount, bankShortName} from '~/lib/bankAccount';
import {fonts, palette, tones} from '~/lib/theme';

const subtitleOf = (bank: BankAccount | null) => {
  if (!bank) return 'Your admin verifies it, then you can request payouts.';
  switch (bank.status) {
    case 'VERIFIED':
      return 'Your payouts are sent to this account.';
    case 'REJECTED':
      return bank.rejectReason
        ? `Reason: ${bank.rejectReason}. Correct it and submit again.`
        : 'Correct the details and submit again.';
    default:
      return 'You can request a payout once your admin verifies it.';
  }
};

/** Wallet me payout ka bank account — add / status; tap pe poori details */
export const BankAccountCard = ({bank, onPress}: {bank: BankAccount | null; onPress: () => void}) => {
  const meta = bank ? BANK_STATUS_META[bank.status] : null;
  return (
    <Card onPress={onPress} style={st.card}>
      <IconTile icon={Landmark} tone={meta?.tone || 'warn'} size={44} />
      <View style={{flex: 1, minWidth: 0}}>
        <Text style={st.title} numberOfLines={1}>
          {bank ? bankShortName(bank) : 'Add your bank account'}
        </Text>
        <Text style={[st.sub, bank?.status === 'REJECTED' && {color: tones.danger.fg}]}>{subtitleOf(bank)}</Text>
        {meta ? <Pill label={meta.label} tone={meta.tone} style={{marginTop: 8}} /> : null}
      </View>
      <ChevronRight size={18} color={palette.faint} />
    </Card>
  );
};

const st = StyleSheet.create({
  card: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14},
  title: {fontFamily: fonts.bold, fontSize: 15, color: palette.text},
  sub: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted, marginTop: 2, lineHeight: 18},
});

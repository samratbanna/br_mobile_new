import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import Modal from 'react-native-modal';
import {ArrowRight, UserPlus, X} from 'lucide-react-native';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {NewLead, useAddMyLead} from '~/services/referral.service';
import {useLeadStore} from '~/store/lead.store';
import {Button, IconButton, IconTile, Press} from '~/components/ds';
import {fonts, palette, radius} from '~/lib/theme';
import {errorText} from '~/components/referral/ui';

const LEAD_FOR: {key: NewLead['leadFor']; label: string}[] = [
  {key: 'STUDENT', label: 'Student'},
  {key: 'SCHOOL', label: 'School'},
  {key: 'CLIENT', label: 'Product'},
];

const emptyForm: NewLead = {name: '', contact: '', email: '', leadFor: '', schoolName: '', city: '', note: ''};

/** Referral khud lead daale — wo Leads tab me dikhti hai */
export const AddLeadSheet = ({visible, onClose}: {visible: boolean; onClose: () => void}) => {
  const [form, setForm] = useState<NewLead>(emptyForm);
  const {mutate, isPending} = useAddMyLead();
  const refreshLeads = useLeadStore(s => s.refreshLeads);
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
          refreshLeads();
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
  sub: {fontFamily: fonts.medium, fontSize: 13, color: palette.muted, marginTop: 2},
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
});

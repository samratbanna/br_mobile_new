import React, {useMemo, useState} from 'react';
import {ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View} from 'react-native';
import Modal from 'react-native-modal';
import {ArrowRight, FileText, UserPlus, X} from 'lucide-react-native';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import {APP_CONFIG} from '~/lib/appConfig';
import {useSessionContext} from '~/providers/session/ctx';
import {
  LeadFormField,
  leadFormPath,
  useLeadFormGeo,
  useMyLeadForm,
  useSubmitLeadForm,
} from '~/services/referral.service';
import {useLeadStore} from '~/store/lead.store';
import {Button, EmptyState, IconButton, IconTile} from '~/components/ds';
import {fonts, palette} from '~/lib/theme';
import {errorText} from '~/components/referral/ui';
import {FormValues, LeadFormInput, toSubmitValues, validateFields, valueOf} from '~/components/referral/LeadFormFields';

/**
 * Referral khud lead daale — sirf wahi form jo use mila hai (uski lead link
 * wala, admin → Forms). Lead uske naam banti hai aur Leads tab me dikhti hai.
 */
export const AddLeadSheet = ({me, visible, onClose}: {me: any; visible: boolean; onClose: () => void}) => {
  const {organization} = useSessionContext();
  const orgId: string = organization?._id || APP_CONFIG.organizationId;
  const path = leadFormPath(me?.links?.leadForm);

  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refreshLeads = useLeadStore(s => s.refreshLeads);
  const {data: form, isLoading, isError, refetch} = useMyLeadForm(path, orgId, visible);
  const {mutate, isPending} = useSubmitLeadForm();

  const fields = useMemo(
    () => (form?.fields || []).filter(f => f.isActive !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [form],
  );
  const keyOf = (standard: string) => fields.find(f => f.standardField === standard)?.key;
  const stateKey = keyOf('state');
  const districtKey = keyOf('district');
  const areaKey = keyOf('area');
  const stateId: string = (stateKey && values[stateKey]) || '';
  const districtId: string = (districtKey && values[districtKey]) || '';

  const states = useLeadFormGeo(path, 'states', {organizationId: orgId}, visible && !!stateKey);
  const districts = useLeadFormGeo(
    path,
    'districts',
    {organizationId: orgId, stateId},
    visible && !!districtKey && !!stateId,
  );
  const areas = useLeadFormGeo(
    path,
    'areas',
    {organizationId: orgId, stateId, districtId},
    visible && !!areaKey && !!stateId && !!districtId,
  );

  const setField = (key: string, value: any) => {
    setValues(prev => {
      const next = {...prev, [key]: value};
      // upar wala badla to neeche ka chuna hua galat ho jaata hai
      if (key === stateKey && districtKey) next[districtKey] = '';
      if ((key === stateKey || key === districtKey) && areaKey) next[areaKey] = '';
      return next;
    });
    setErrors(({[key]: _gone, ...rest}) => rest);
  };

  /** State / district / area ki list — baaki fields ke liye kuch nahi */
  const locationProps = (f: LeadFormField) => {
    const q = {state: states, district: districts, area: areas}[f.standardField || ''];
    if (!q) return {};
    const waitFor = f.standardField === 'district' && !stateId ? 'state' : f.standardField === 'area' && !districtId ? 'district' : '';
    return {
      options: (q.data || []).map(o => ({value: o._id, label: o.name})),
      loading: q.isLoading,
      disabled: !!waitFor,
      placeholder: waitFor ? `Select a ${waitFor} first` : `Select ${f.label.toLowerCase()}`,
    };
  };

  const submit = () => {
    const found = validateFields(fields, values);
    setErrors(found);
    const first = Object.values(found)[0];
    if (first) return showErrorToast(first);
    if (!path) return;
    mutate(
      {path, organizationId: orgId, referralCode: String(me?.code || ''), values: toSubmitValues(fields, values)},
      {
        onSuccess: (res: any) => {
          if (res?.data?.isDuplicate) showSuccessToast('Lead already exists', 'Our team already has this number');
          else showSuccessToast('Lead added', 'Our team will reach out soon');
          setValues({});
          refreshLeads();
          onClose();
        },
        onError: (e: any) => showErrorToast(errorText(e, 'Could not add lead')),
      },
    );
  };

  const body = () => {
    if (isLoading) return <ActivityIndicator color={palette.primary} style={{marginVertical: 60}} />;
    if (isError) {
      return (
        <EmptyState
          icon={FileText}
          title="Couldn't load your form"
          subtitle="Check your internet and try again."
          action="Try again"
          onAction={() => refetch()}
        />
      );
    }
    if (!fields.length) {
      return (
        <EmptyState
          icon={FileText}
          title="No form assigned yet"
          subtitle="Ask your admin to choose a referral form for you. It will open here."
        />
      );
    }
    return (
      <>
        <ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight: 460}}>
          {fields.map(f => (
            <LeadFormInput
              key={f.key}
              field={f}
              value={valueOf(f, values)}
              error={errors[f.key]}
              onChange={v => setField(f.key, v)}
              {...locationProps(f)}
            />
          ))}
        </ScrollView>
        <Button label="Add lead" onPress={submit} loading={isPending} icon={ArrowRight} style={{marginTop: 18}} />
      </>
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
              <Text style={st.sheetTitle} numberOfLines={1}>
                {form?.name || 'Add a lead'}
              </Text>
              <Text style={st.sub}>It goes to your team and counts as yours.</Text>
            </View>
            <IconButton icon={X} label="Close" onPress={onClose} size={44} />
          </View>
          {body()}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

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
});

import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import {CalendarDays, Check, ChevronDown, ChevronUp} from 'lucide-react-native';
import {Press} from '~/components/ds';
import {fonts, palette, radius, tones} from '~/lib/theme';
import {LeadFormField} from '~/services/referral.service';

/**
 * Admin ke Forms me bana form app me — field types wahi jo web ke share link
 * page pe (admin `publicForm/CustomFormFields`), values bhi usi shakal me.
 */

export type FormValues = Record<string, any>;
export type Option = {value: string; label: string};

const isMulti = (f: LeadFormField) => f.fieldType === 'checkbox' || f.fieldType === 'multiselect';

export const isLocation = (f: LeadFormField) => ['state', 'district', 'area'].includes(f.standardField || '');

export const valueOf = (f: LeadFormField, values: FormValues) =>
  values[f.key] ?? (isMulti(f) ? [] : f.fieldType === 'switch' ? false : '');

const isEmpty = (v: any) => (Array.isArray(v) ? v.length === 0 : v === undefined || v === null || String(v).trim() === '');

/** Sirf 10 ank — paste me aaya +91 / 0 hata ke (backend bhi yahi karta hai) */
const cleanMobile = (raw: string) => {
  let d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
};

export const validateFields = (fields: LeadFormField[], values: FormValues) => {
  const errors: Record<string, string> = {};
  fields.forEach(f => {
    const v = valueOf(f, values);
    if (isEmpty(v)) {
      if (f.required) errors[f.key] = `${f.label} is required`;
    } else if (f.fieldType === 'tel' && !/^\d{10}$/.test(String(v))) {
      errors[f.key] = 'Enter a 10 digit mobile number';
    }
  });
  return errors;
};

/** Submit ke liye — khaali field nahi bhejte */
export const toSubmitValues = (fields: LeadFormField[], values: FormValues) =>
  fields
    .map(f => {
      const v = valueOf(f, values);
      return {fieldKey: f.key, value: typeof v === 'string' ? v.trim() : v};
    })
    .filter(v => !isEmpty(v.value));

export const LeadFormInput = ({
  field,
  value,
  error,
  onChange,
  options,
  loading,
  disabled,
  placeholder,
}: {
  field: LeadFormField;
  value: any;
  error?: string;
  onChange: (v: any) => void;
  /** State / district / area ki list — baaki fields ke options form se */
  options?: Option[];
  loading?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) => {
  const own = useMemo<Option[]>(
    () =>
      [...(field.options || [])]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(o => ({value: o.name, label: o.name})),
    [field.options],
  );

  const input = () => {
    if (isLocation(field) || field.fieldType === 'select') {
      return (
        <SelectInput
          label={field.label}
          value={value}
          onChange={onChange}
          options={options || own}
          loading={loading}
          disabled={disabled}
          placeholder={placeholder || 'Select'}
        />
      );
    }
    switch (field.fieldType) {
      case 'radio':
        return (
          <Choices options={own} selected={value ? [value] : []} onPress={v => onChange(v === value && !field.required ? '' : v)} />
        );
      case 'checkbox':
      case 'multiselect':
        return (
          <Choices
            multi
            options={own}
            selected={value}
            onPress={v => onChange(value.includes(v) ? value.filter((x: string) => x !== v) : [...value, v])}
          />
        );
      case 'switch':
        return (
          <Switch
            accessibilityLabel={field.label}
            value={!!value}
            onValueChange={onChange}
            trackColor={{true: palette.primary, false: palette.border}}
            style={{alignSelf: 'flex-start'}}
          />
        );
      case 'date':
        return <DateInput label={field.label} value={value} onChange={onChange} />;
      default: {
        const tel = field.fieldType === 'tel';
        const multiline = field.fieldType === 'textarea';
        return (
          <TextInput
            accessibilityLabel={field.label}
            value={String(value)}
            onChangeText={t => onChange(tel ? cleanMobile(t) : t)}
            maxLength={tel ? undefined : field.maxLength || undefined}
            multiline={multiline}
            placeholder={tel ? '10 digit number' : undefined}
            placeholderTextColor={palette.faint}
            keyboardType={
              tel ? 'phone-pad' : field.fieldType === 'email' ? 'email-address' : field.fieldType === 'number' ? 'numeric' : 'default'
            }
            autoCapitalize={field.fieldType === 'email' ? 'none' : 'sentences'}
            style={[st.input, multiline && st.multiline]}
          />
        );
      }
    }
  };

  return (
    <View>
      <Text style={st.label}>
        {field.label}
        {field.required ? ' *' : ''}
      </Text>
      {input()}
      {error ? <Text style={st.error}>{error}</Text> : null}
    </View>
  );
};

/** Chips — ek (radio) ya kai (checkbox / multiselect) */
export const Choices = ({
  options,
  selected,
  onPress,
  multi,
}: {
  options: Option[];
  selected: string[];
  onPress: (v: string) => void;
  multi?: boolean;
}) => (
  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
    {options.map(o => {
      const on = selected.includes(o.value);
      return (
        <Press
          key={o.value}
          accessibilityRole={multi ? 'checkbox' : 'radio'}
          accessibilityState={multi ? {checked: on} : {selected: on}}
          onPress={() => onPress(o.value)}
          style={[st.choice, on && {backgroundColor: palette.ink}]}>
          <Text style={[st.choiceText, on && {color: '#fff'}]}>{o.label}</Text>
        </Press>
      );
    })}
  </View>
);

/** Dropdown — list wahin neeche khulti hai (sheet ke upar doosra modal nahi) */
export const SelectInput = ({
  label,
  value,
  onChange,
  options,
  loading,
  disabled,
  placeholder,
  style,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  loading?: boolean;
  disabled?: boolean;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const picked = options.find(o => o.value === value);
  const q = search.trim().toLowerCase();
  const shown = q ? options.filter(o => o.label.toLowerCase().includes(q)) : options;
  const Arrow = open ? ChevronUp : ChevronDown;

  const pick = (v: string) => {
    onChange(v === value ? '' : v);
    setOpen(false);
    setSearch('');
  };

  return (
    <View>
      <Press
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${picked?.label || placeholder}`}
        accessibilityState={{expanded: open && !disabled, disabled: !!disabled}}
        disabled={disabled}
        onPress={() => setOpen(o => !o)}
        style={[st.input, st.rowInput, style, disabled && {opacity: 0.6}]}>
        <Text style={[st.inputText, !picked && {color: palette.faint}]} numberOfLines={1}>
          {picked?.label || placeholder}
        </Text>
        {loading ? <ActivityIndicator size="small" color={palette.primary} /> : <Arrow size={18} color={palette.muted} />}
      </Press>
      {open && !disabled && !loading ? (
        <View style={st.list}>
          {options.length > 8 ? (
            <TextInput
              accessibilityLabel={`Search ${label}`}
              value={search}
              onChangeText={setSearch}
              placeholder="Search"
              placeholderTextColor={palette.faint}
              style={st.search}
            />
          ) : null}
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{maxHeight: 220}}>
            {shown.map(o => (
              <Press
                key={o.value}
                accessibilityRole="button"
                accessibilityState={{selected: o.value === value}}
                onPress={() => pick(o.value)}
                style={({pressed}) => [st.option, pressed && {opacity: 0.6}]}>
                <Text style={st.inputText}>{o.label}</Text>
                {o.value === value ? <Check size={18} color={palette.primaryText} /> : null}
              </Press>
            ))}
            {!shown.length ? <Text style={st.none}>Nothing found</Text> : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};

/** Value "YYYY-MM-DD" — web ke date input jaisi */
const DateInput = ({label, value, onChange}: {label: string; value: string; onChange: (v: string) => void}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Press
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? moment(value).format('DD MMM YYYY') : 'Select date'}`}
        onPress={() => {
          Keyboard.dismiss(); // warna iOS picker keyboard ke peeche khulta hai
          setOpen(true);
        }}
        style={[st.input, st.rowInput]}>
        <Text style={[st.inputText, !value && {color: palette.faint}]}>
          {value ? moment(value).format('DD MMM YYYY') : 'Select date'}
        </Text>
        <CalendarDays size={18} color={palette.muted} />
      </Press>
      <DateTimePickerModal
        isVisible={open}
        mode="date"
        date={value ? moment(value).toDate() : new Date()}
        onConfirm={d => {
          setOpen(false);
          onChange(moment(d).format('YYYY-MM-DD'));
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
};

const st = StyleSheet.create({
  label: {fontFamily: fonts.bold, fontSize: 13, color: palette.text, marginTop: 14, marginBottom: 6},
  error: {fontFamily: fonts.medium, fontSize: 12, color: tones.danger.fg, marginTop: 5},
  input: {
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: palette.text,
    backgroundColor: palette.field,
  },
  multiline: {height: 84, paddingTop: 14, textAlignVertical: 'top'},
  rowInput: {flexDirection: 'row', alignItems: 'center', gap: 10},
  inputText: {flex: 1, fontFamily: fonts.medium, fontSize: 15, color: palette.text},
  choice: {
    minHeight: 44,
    borderRadius: 13,
    paddingHorizontal: 16,
    backgroundColor: palette.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: {fontFamily: fonts.semibold, fontSize: 14, color: palette.body},
  list: {
    marginTop: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    overflow: 'hidden',
  },
  search: {
    height: 44,
    paddingHorizontal: 14,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: palette.text,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  option: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14},
  none: {fontFamily: fonts.medium, fontSize: 14, color: palette.muted, padding: 14},
});

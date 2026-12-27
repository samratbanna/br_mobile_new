import React, {useMemo, useRef, useState} from 'react';
import {ScrollView} from 'react-native-gesture-handler';
import {LEAD_STATUS_LIST, LeadStatus} from '~/lib/constants';
import {
  Ban,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronUp,
  Circle,
  CircleCheck,
  Copy,
  Flag,
  Handshake,
  Hash,
  Info,
  Landmark,
  Languages,
  Link,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Navigation,
  Phone,
  PhoneCall,
  PhoneOff,
  Presentation,
  School,
  Share2,
  Sparkles,
  StickyNote,
  ThumbsDown,
  Type,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react-native';
import {findIndex, size} from 'lodash';
import {ActivityIndicator, Keyboard, Linking, Pressable, Share, Text, TextInput, TextStyle, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  getFollowUps,
  addFollowup,
  updateLead,
  getAllCallLogList,
  getAllDemoList,
  getStaffList,
  addDemo,
  AddDemoParams,
  fetchMeetingStartUrl,
  getMeetingZoomStatus,
} from '~/services/lead.service';
import moment from 'moment';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {useLeadStore} from '~/store/lead.store';
import {CustomField, Followups, LeadDemo} from '~/interfaces/lead.interface';
import {useSessionContext} from '~/providers/session/ctx';
import {Press, 
  ActionBar,
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  IconTile,
  InfoRow,
  InkHeader,
  LucideIcon,
  Pill,
  Screen,
  SectionHeader,
  Segmented,
  T,
} from '~/components/ds';
import {BottomSheet, KeyboardScrollView} from '~/components/ds/keyboard';
import {SelectInput} from '~/components/referral/LeadFormFields';
import {canAssignFollowUp} from '~/lib/staffRole';
import {fonts, leadStatusMeta, palette, tones, ToneName} from '~/lib/theme';

/* ------------------------------------------------------------ helpers */

const sendWhatsApp = (phoneNumber: string) => {
  // Ensure phone number is with country code, e.g., +91 for India
  const url = `whatsapp://send?phone=${phoneNumber}`;

  Linking.openURL(url).catch(() => {
    alert('Make sure WhatsApp is installed on your device');
  });
};
const dialCall = (phoneNumber: string) => {
  const url = `tel:${phoneNumber}`;
  Linking.openURL(url);
};
const sendEmail = (email: string) => {
  Linking.openURL(`mailto:${email}`);
};
const openDirections = (address: string) => {
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);
};

type ActivityKind = 'followup' | 'meeting' | 'demo';

/** What staff can add to a lead. Each has its own icon and colour on its form and list card. */
const ACTIVITY: Record<ActivityKind, {label: string; icon: LucideIcon; tone: ToneName}> = {
  followup: {label: 'Follow-up', icon: CalendarClock, tone: 'info'},
  meeting: {label: 'Meeting', icon: Handshake, tone: 'green'},
  demo: {label: 'Demo', icon: Presentation, tone: 'warn'},
};

/** Moving a lead to one of these stages also opens its form, like the admin panel */
const STAGE_FORM: Record<string, ActivityKind> = {
  [LeadStatus.FOLLOWUP]: 'followup',
  [LeadStatus.MEETING_SCHEDULED]: 'meeting',
  [LeadStatus.DEMO_SCHEDULED]: 'demo',
};

/** White box with a thin border, used by every field in the lead forms */
const fieldBox = {backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border};

/** Shared input look for the lead forms */
export const fieldStyle: TextStyle = {
  width: '100%',
  ...fieldBox,
  borderRadius: 14,
  paddingHorizontal: 14,
  paddingVertical: 13,
  fontFamily: fonts.medium,
  fontSize: 14,
  color: palette.text,
  textAlignVertical: 'top',
};

/** Field label above an input */
const FieldLabel = ({children, required}: {children: string; required?: boolean}) => (
  <T variant="caption" style={{marginBottom: 6, marginTop: 14, color: palette.body}}>
    {children}
    {required ? <Text style={{color: tones.danger.fg}}> *</Text> : null}
  </T>
);

/** Tappable field that opens the date-time picker */
const DateField = ({value, onPress}: {value?: string; onPress: () => void}) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel="Select date and time"
    onPress={() => {
      Keyboard.dismiss(); // warna iOS picker keyboard ke peeche khulta hai
      onPress();
    }}
    style={({pressed}) => ({
      ...fieldBox,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
      opacity: pressed ? 0.8 : 1,
    })}>
    <CalendarDays size={18} color={palette.muted} />
    <Text style={{fontFamily: fonts.medium, fontSize: 14, color: value ? palette.text : palette.faint}}>
      {value ?? 'Select Date Time'}
    </Text>
  </Press>
);

/** Bottom sheet wrapper used by every lead form */
export const LeadSheet = ({
  isVisible,
  onClose,
  onHidden,
  children,
}: {
  isVisible: boolean;
  onClose: () => void;
  /** Runs when the closing animation has finished */
  onHidden?: () => void;
  children: React.ReactNode;
}) => (
  <BottomSheet
    testID={'modal'}
    visible={isVisible}
    onClose={onClose}
    onModalHide={onHidden}
    backdropColor={palette.ink}
    backdropOpacity={0.5}
    animationIn="slideInUp"
    animationOut="slideOutDown"
    useNativeDriverForBackdrop>
    {children}
  </BottomSheet>
);

/**
 * White sheet body with grabber, title and close button. `kind` adds the icon
 * and accent colour of a follow-up, meeting or demo.
 */
const SheetCard = ({
  title,
  subtitle,
  kind,
  onClose,
  children,
  maxHeight = '88%',
}: {
  title: string;
  subtitle?: string;
  kind?: ActivityKind;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: `${number}%`;
}) => {
  const insets = useSafeAreaInsets();
  const look = kind ? ACTIVITY[kind] : undefined;
  return (
    <View
      style={{
        backgroundColor: palette.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: insets.bottom + 20,
        flexShrink: 1,
        maxHeight,
      }}>
      <View style={{alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: look ? tones[look.tone].solid : palette.line, marginBottom: 12}} />
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        {look ? <IconTile icon={look.icon} tone={look.tone} size={44} /> : null}
        <View style={{flex: 1, minWidth: 0}}>
          <T variant="title" style={{fontSize: 20}}>
            {title}
          </T>
          {subtitle ? (
            <T variant="caption" numberOfLines={1} style={{color: palette.body}}>
              {subtitle}
            </T>
          ) : null}
        </View>
        <IconButton icon={X} label="Close" onPress={onClose} size={44} />
      </View>
      {children}
    </View>
  );
};

/* ------------------------------------------------------- shared view */

export type LeadField = {title: string; value: any; icon: LucideIcon};

/** Icons for the lead detail rows */
export const leadFieldIcon: Record<string, LucideIcon> = {
  Name: UserRound,
  Business: Building2,
  Mobile: Phone,
  Whatsapp: MessageCircle,
  Email: Mail,
  Medium: Languages,
  Address: MapPin,
  'School Type': School,
  Block: MapIcon,
  Tehsil: Landmark,
  District: Landmark,
  State: MapIcon,
  Pincode: Hash,
  message: MessageSquareText,
  Remark: StickyNote,
  'About You': Info,
  totalStudent: Users,
};

/** State khaali ho par District bhara ho to row chhupti nahi, "—" dikhta hai */
export const stateOrDash = (lead: any): string | undefined => lead?.state || (lead?.district ? '—' : undefined);

/** Name shown for a lead in headers and forms */
const leadName = (lead: any): string => lead?.ownerName || lead?.schoolName || 'Lead';

/** Everything the Follow-ups and Calls tabs show, with one `refresh` for all of it */
export const useLeadActivity = (leadId?: string) => {
  const id = leadId as string;
  const followups = getFollowUps({leadId: id});
  const meetings = getAllDemoList({leadId: id});
  const demos = getAllDemoList({leadId: id, isDemo: true});
  const callLogs = getAllCallLogList({leadId: id});
  return {
    followups: followups.data || [],
    meetings: meetings.data || [],
    demos: demos.data || [],
    callLogs: callLogs.data || [],
    refresh: () => {
      followups.refetch();
      meetings.refetch();
      demos.refetch();
      callLogs.refetch();
    },
  };
};

type DetailTab = 'details' | 'followup' | 'calls';

const QuickAction = ({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
}) => {
  const disabled = !onPress;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => ({flex: 1, alignItems: 'center', gap: 6, opacity: disabled ? 0.35 : pressed ? 0.75 : 1})}>
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 17,
          backgroundColor: palette.inkSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon size={20} color="#fff" strokeWidth={2} />
      </View>
      <Text style={{fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted}}>{label}</Text>
    </Press>
  );
};

const BarAction = ({
  icon: Icon,
  label,
  onPress,
  highlight,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  highlight?: boolean;
}) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({pressed}) => ({
      flex: 1,
      height: 52,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 6,
      backgroundColor: highlight ? palette.highlight : palette.ink,
      opacity: pressed ? 0.85 : 1,
    })}>
    <Icon size={16} color={highlight ? palette.onHighlight : '#fff'} strokeWidth={2.2} />
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={{fontFamily: fonts.extrabold, fontSize: 13, color: highlight ? palette.onHighlight : '#fff'}}>
      {label}
    </Text>
  </Press>
);

/* ------------------------------------------------------------- stage */

const STAGE_ICON: Record<string, LucideIcon> = {
  [LeadStatus.PENDING]: Sparkles,
  [LeadStatus.RINGING]: PhoneCall,
  [LeadStatus.FOLLOWUP]: CalendarClock,
  [LeadStatus.MEETING_SCHEDULED]: Handshake,
  [LeadStatus.DEMO_SCHEDULED]: Presentation,
  [LeadStatus.NOT_INTERESTED]: ThumbsDown,
  [LeadStatus.WRONG_NUMBER]: PhoneOff,
  [LeadStatus.DUPLICATE]: Copy,
  [LeadStatus.REJECTED]: Ban,
};

/** Is stage pe lead band ho jaati hai — sheet me alag group me dikhte hain */
const CLOSED_STAGES: string[] = [
  LeadStatus.NOT_INTERESTED,
  LeadStatus.WRONG_NUMBER,
  LeadStatus.DUPLICATE,
  LeadStatus.REJECTED,
];

const STAGE_GROUPS = [
  {title: 'In progress', stages: LEAD_STATUS_LIST.filter(s => !CLOSED_STAGES.includes(s))},
  {title: 'Closed', stages: LEAD_STATUS_LIST.filter(s => CLOSED_STAGES.includes(s))},
];

/** Action-bar button: current stage dikhata hai, tap pe stage sheet kholta hai */
const StageButton = ({status, onPress}: {status?: string; onPress?: () => void}) => {
  const meta = leadStatusMeta(status);
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`Stage: ${meta.label}`}
      accessibilityHint={onPress ? 'Opens the stage list' : undefined}
      accessibilityState={{disabled: !onPress}}
      disabled={!onPress}
      onPress={onPress}
      style={({pressed}) => ({
        flex: 1,
        height: 52,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        backgroundColor: palette.ink,
        opacity: pressed ? 0.85 : 1,
      })}>
      <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: toneDot(meta.tone)}} />
      <View style={{flex: 1, minWidth: 0}}>
        <Text style={{fontFamily: fonts.semibold, fontSize: 11, color: palette.inkMuted}}>Stage</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{fontFamily: fonts.extrabold, fontSize: 13, color: '#fff'}}>
          {meta.label}
        </Text>
      </View>
      {onPress ? <ChevronUp size={16} color={palette.inkMuted} strokeWidth={2.2} /> : null}
    </Press>
  );
};

const StageOption = ({status, selected, onPress}: {status: string; selected: boolean; onPress: () => void}) => {
  const meta = leadStatusMeta(status);
  return (
    <Press
      accessibilityRole="radio"
      accessibilityLabel={meta.label}
      accessibilityState={{checked: selected}}
      onPress={onPress}
      style={({pressed}) => ({
        // do column — gap ke liye 50% se thoda kam, baaki flexGrow bharta hai
        flexBasis: '47%',
        flexGrow: 1,
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 9,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: selected ? palette.primary : palette.border,
        backgroundColor: selected ? palette.primarySoft : palette.surface,
        opacity: pressed ? 0.8 : 1,
      })}>
      <IconTile icon={STAGE_ICON[status] ?? Flag} tone={meta.tone} size={36} />
      <Text
        numberOfLines={2}
        style={{flex: 1, fontFamily: selected ? fonts.bold : fonts.semibold, fontSize: 13, color: palette.text}}>
        {meta.label}
      </Text>
      {selected ? <Check size={16} color={palette.primaryText} strokeWidth={2.6} /> : null}
    </Press>
  );
};

/** Stage chuno, phir confirm — galat tap se lead ka stage nahi badalta */
const StageSheet = ({
  current,
  onClose,
  onSubmit,
}: {
  current?: string;
  onClose: () => void;
  onSubmit: (status: string) => void;
}) => {
  const [picked, setPicked] = useState(current);
  return (
    <SheetCard title="Change stage" onClose={onClose} maxHeight="88%">
      <ScrollView style={{flexGrow: 0, flexShrink: 1}} showsVerticalScrollIndicator={false}>
        <View accessibilityRole="radiogroup">
          {STAGE_GROUPS.map(group => (
            <View key={group.title}>
              <T variant="caption" style={{marginTop: 16, marginBottom: 8}}>
                {group.title}
              </T>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                {group.stages.map(s => (
                  <StageOption key={s} status={s} selected={s === picked} onPress={() => setPicked(s)} />
                ))}
                {/* odd count: aakhri tile poori width na le */}
                {group.stages.length % 2 ? <View style={{flexBasis: '47%', flexGrow: 1}} /> : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <Button
        label="Update stage"
        disabled={!picked || picked === current}
        onPress={() => picked && onSubmit(picked)}
        style={{marginTop: 20}}
      />
    </SheetCard>
  );
};

/**
 * One lead: header, details, activity, action bar with stage, and the
 * follow-up / meeting / demo forms. The lead itself and its status update stay
 * in the caller (LeadDetails / LeadDetails-from-id).
 */
export const LeadDetailView = ({
  lead,
  statusIndex,
  onSelectStatus,
  fields,
  phoneNumber,
  whatsAppNumber,
  activity,
  udpateLeadStatus,
  onViewAllDetails,
  onBack,
  children,
}: {
  lead: any;
  statusIndex: number;
  onSelectStatus: (index: number) => void;
  fields: LeadField[];
  phoneNumber?: string;
  whatsAppNumber?: string;
  activity: ReturnType<typeof useLeadActivity>;
  udpateLeadStatus: (payload: any, options?: any) => void;
  onViewAllDetails?: () => void;
  onBack?: () => void;
  children?: React.ReactNode;
}) => {
  const [tab, setTab] = useState<DetailTab>('details');
  const name = leadName(lead);
  const contactLine = [lead?.ownerName ? lead?.schoolName : null, lead?.contact].filter(Boolean).join(' · ');
  const [stageOpen, setStageOpen] = useState(false);
  const [form, setForm] = useState<ActivityKind | null>(null);
  const closeForm = () => setForm(null);
  // iOS cannot open a second modal while the first is still closing, so the
  // form waits here until the stage sheet is gone
  const formAfterStage = useRef<ActivityKind | null>(null);
  const isConverted = lead?.status === LeadStatus.CONVERTED;
  // Jo status app ki list me nahi (IN_PROCESS, DONE…) use waisa hi dikhao, "New" nahi
  const shownStatus =
    lead?.status && !LEAD_STATUS_LIST.includes(lead.status) ? lead.status : LEAD_STATUS_LIST.at(statusIndex);
  const visibleFields = fields.filter(f => !!f.value);

  const header = (
    <InkHeader title="Lead Detail" onBack={onBack}>
      <View style={{alignItems: 'center', marginTop: 10}}>
        <View style={{borderRadius: 26, borderWidth: 3, borderColor: palette.inkSoft}}>
          <Avatar name={name} size={72} />
        </View>
        <T variant="title" color="#fff" numberOfLines={2} style={{marginTop: 12, textAlign: 'center'}}>
          {name}
        </T>
        {contactLine ? (
          <T variant="caption" color={palette.inkMuted} numberOfLines={1} style={{marginTop: 4, fontSize: 13}}>
            {contactLine}
          </T>
        ) : null}
      </View>
      <View style={{flexDirection: 'row', marginTop: 20}}>
        <QuickAction icon={Phone} label="Call" onPress={phoneNumber ? () => dialCall(phoneNumber) : undefined} />
        <QuickAction
          icon={MessageCircle}
          label="WhatsApp"
          onPress={whatsAppNumber ? () => sendWhatsApp(whatsAppNumber) : undefined}
        />
        <QuickAction icon={Mail} label="Email" onPress={lead?.email ? () => sendEmail(lead.email) : undefined} />
        <QuickAction
          icon={Navigation}
          label="Directions"
          onPress={lead?.schoolAddress ? () => openDirections(lead.schoolAddress) : undefined}
        />
      </View>
    </InkHeader>
  );

  return (
    <View style={{flex: 1, backgroundColor: palette.canvas}}>
      <Screen scroll header={header} bottomInset={100} contentStyle={{paddingTop: 16}}>
        <Segmented<DetailTab>
          options={[
            {label: 'Details', value: 'details'},
            {label: 'Follow-ups', value: 'followup'},
            {label: 'Calls', value: 'calls'},
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'details' ? (
          <>
            <Card style={{paddingVertical: 6}}>
              {size(visibleFields) > 0 ? (
                visibleFields.map((f, i) => (
                  <InfoRow key={f.title} icon={f.icon} label={f.title} value={f.value} first={i === 0} />
                ))
              ) : (
                <T style={{paddingVertical: 12, color: palette.muted}}>No details available</T>
              )}
            </Card>
            {onViewAllDetails ? (
              <Button label="View All Detail" variant="outline" size="md" icon={Info} onPress={onViewAllDetails} />
            ) : null}
          </>
        ) : null}

        {tab === 'followup' ? (
          <ActivityList followups={activity.followups} meetings={activity.meetings} demos={activity.demos} />
        ) : null}
        {tab === 'calls' ? (
          <>
            <SectionHeader title="Call Logs List" />
            <CallLogLists callLogs={activity.callLogs} />
          </>
        ) : null}
      </Screen>

      <ActionBar>
        <StageButton status={shownStatus} onPress={isConverted ? undefined : () => setStageOpen(true)} />
        <BarAction icon={CalendarClock} label="Add Follow-up" onPress={() => setForm('followup')} highlight />
      </ActionBar>

      <LeadSheet
        isVisible={stageOpen}
        onClose={() => setStageOpen(false)}
        onHidden={() => {
          if (formAfterStage.current) setForm(formAfterStage.current);
          formAfterStage.current = null;
        }}>
        <StageSheet
          current={shownStatus}
          onClose={() => setStageOpen(false)}
          onSubmit={status => {
            formAfterStage.current = STAGE_FORM[status] ?? null;
            setStageOpen(false);
            onSelectStatus(LEAD_STATUS_LIST.indexOf(status));
          }}
        />
      </LeadSheet>

      <LeadSheet isVisible={form === 'followup'} onClose={closeForm}>
        <AddFollowupModal
          onClose={closeForm}
          lead={lead}
          refresh={activity.refresh}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={form === 'meeting'} onClose={closeForm}>
        <AddMeetingModal
          onClose={closeForm}
          lead={lead}
          refresh={activity.refresh}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={form === 'demo'} onClose={closeForm}>
        <AddMeetingModal
          isDemo
          onClose={closeForm}
          lead={lead}
          refresh={activity.refresh}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>

      {children}
    </View>
  );
};

/* ------------------------------------------------------------ screen */

export const LeadDetails = ({onBack}: {onBack?: () => void}) => {
  const {
    selectedLeadIndex,
    selectedCategory,
    categorizedLeads,
    updateLeadStatus,
  } = useLeadStore();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [customFieldsVisible, setCustomFieldsVisible] = useState(false);
  const toggleCustomFieldsVisible = () =>
    setCustomFieldsVisible(!customFieldsVisible);

  // Must stay above `leadList` / `lead`: they re-read the store when `isPending`
  // changes, so the forms see the new stage
  const {mutate: udpateLeadStatus, isPending} = updateLead({
    onSuccess: (response: any) => {
      const findSelectedIndex = findIndex(
        LEAD_STATUS_LIST,
        s => s == response?.status,
      );
      console.log('findSelectedIndex', findSelectedIndex);

      if (findSelectedIndex > 0) setSelectedIndex(findSelectedIndex);
      updateLeadStatus(selectedCategory, lead?._id, response?.status);
      activity.refresh(); // the backend also adds a call log on a status change
      showSuccessToast('status updated');
    },
    onError: (error: Error) => {},
  });

  const leadList = useMemo(
    () => categorizedLeads[selectedCategory],
    [isPending],
  );
  const lead = useMemo(
    () => leadList.at(selectedLeadIndex),
    [isPending, selectedLeadIndex],
  );

  const activity = useLeadActivity(lead?._id);

  useMemo(() => {
    const findSelectedIndex = findIndex(
      LEAD_STATUS_LIST,
      s => s == lead?.status,
    );
    if (findSelectedIndex > 0) setSelectedIndex(findSelectedIndex);
  }, [lead]);

  const l: any = lead;
  const fields: LeadField[] = [
    {title: 'Name', value: l?.ownerName},
    {title: 'Business', value: l?.schoolName},
    {title: 'Mobile', value: l?.contact},
    {title: 'Whatsapp', value: l?.whatsAppNumber},
    {title: 'Email', value: l?.email},
    {title: 'Medium', value: l?.schoolMedium},
    {title: 'Address', value: l?.schoolAddress},
    {title: 'School Type', value: l?.schoolType},
    {title: 'Block', value: l?.blockName},
    {title: 'Tehsil', value: l?.tehsil},
    {title: 'State', value: stateOrDash(l)},
    {title: 'District', value: l?.district},
    {title: 'Pincode', value: l?.pincode},
    {title: 'message', value: l?.message},
    {title: 'Remark', value: l?.remark},
    {title: 'About You', value: l?.aboutYou},
    {title: 'totalStudent', value: l?.totalStudent},
  ].map(f => ({...f, icon: leadFieldIcon[f.title] ?? Info}));

  return (
    <LeadDetailView
      lead={lead}
      statusIndex={selectedIndex}
      onSelectStatus={index => {
        udpateLeadStatus({
          id: lead?._id,
          status: (LEAD_STATUS_LIST.at(index) || '').replace(/ /g, '_'),
        });
        setSelectedIndex(index);
      }}
      fields={fields}
      phoneNumber={lead?.contact || lead?.whatsAppNumber || undefined}
      whatsAppNumber={lead?.whatsAppNumber || lead?.contact || undefined}
      activity={activity}
      udpateLeadStatus={udpateLeadStatus}
      onViewAllDetails={
        lead?.customFields && size(lead.customFields) > 0 ? toggleCustomFieldsVisible : undefined
      }
      onBack={onBack}>
      <LeadSheet isVisible={customFieldsVisible} onClose={toggleCustomFieldsVisible}>
        <CustomFieldsModal
          toggleVisible={toggleCustomFieldsVisible}
          customFields={lead?.customFields}
        />
      </LeadSheet>
    </LeadDetailView>
  );
};

/* -------------------------------------------------------- activity lists */

const fmt = (d?: string) => moment(d).format('DD MMM, YYYY hh:mm a');

/** "Next follow-up" chip shown under an activity item */
const NextDate = ({value}: {value: string}) => (
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      marginTop: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: palette.primarySoft,
    }}>
    <CalendarClock size={14} color={palette.primaryText} />
    <Text style={{fontFamily: fonts.bold, fontSize: 12, color: palette.primaryText}}>
      {`Next Followup Date: ${fmt(value)}`}
    </Text>
  </View>
);

/** Icon tile and pills turn white on a tinted card, or they would blend into it */
const onTint = {backgroundColor: palette.surface};

const ActivityItem = ({
  icon,
  tone,
  tinted,
  children,
  createdAt,
}: {
  icon: LucideIcon;
  tone: ToneName;
  /** Light brand colour behind the card */
  tinted?: boolean;
  children: React.ReactNode;
  createdAt?: string;
}) => (
  <Card
    style={{flexDirection: 'row', gap: 12, padding: 16, ...(tinted ? {backgroundColor: palette.primarySoft} : null)}}>
    <IconTile icon={icon} tone={tone} size={40} style={tinted ? onTint : undefined} />
    <View style={{flex: 1, minWidth: 0}}>
      {children}
      <T variant="caption" style={{marginTop: 8, color: tinted ? palette.muted : palette.faint}}>
        {fmt(createdAt)}
      </T>
    </View>
  </Card>
);

const FollowUpItem = ({item}: {item: Followups}) => {
  const {label, icon, tone} = ACTIVITY.followup;
  return (
    <ActivityItem icon={icon} tone={tone} createdAt={item?.createdAt}>
      <Pill label={label} tone={tone} style={{marginBottom: 8}} />
      <T variant="caption">Remark</T>
      <T variant="label" style={{marginTop: 2, fontFamily: fonts.semibold}}>
        {item?.remark || '—'}
      </T>
      {item?.dateTime ? <NextDate value={item?.dateTime} /> : null}
    </ActivityItem>
  );
};

/** Din `dateTime` me, ghadi `time` me ("15:30", purani entries me "03:30 pm") */
const meetingWhen = (item: LeadDemo) => {
  const clock = moment(item?.time, ['HH:mm', 'hh:mm a'], true);
  return [
    item?.dateTime ? moment(item.dateTime).format('DD MMM, YYYY') : '',
    clock.isValid() ? clock.format('hh:mm a') : '',
  ]
    .filter(Boolean)
    .join(' · ');
};

const shareMeeting = (item: LeadDemo) =>
  Share.share({
    message: [item?.title || (item?.isDemo ? 'Demo' : 'Meeting'), meetingWhen(item), `Join: ${item?.url}`]
      .filter(Boolean)
      .join('\n'),
  }).catch(() => {});

const openMeetingUrl = (url: string) =>
  Linking.openURL(url).catch(() => showErrorToast('Could not open the meeting link'));

const MeetingItem = ({item}: {item: LeadDemo}) => {
  const [starting, setStarting] = useState(false);
  const {label, icon, tone} = ACTIVITY[item?.isDemo ? 'demo' : 'meeting'];
  const isZoom = !!item?.zoom?.meetingId;
  const isOffline = item?.meetingtype === 'OFFLINE';
  const tinted = !item?.isDemo; // only meetings stand out in the list
  const pillStyle = tinted ? onTint : undefined;

  const startAsHost = async () => {
    setStarting(true);
    try {
      await openMeetingUrl(await fetchMeetingStartUrl(item._id));
    } catch (e: any) {
      showErrorToast(e?.message || 'Could not start the meeting');
    } finally {
      setStarting(false);
    }
  };

  return (
    <ActivityItem icon={icon} tone={tone} tinted={tinted} createdAt={item?.createdAt}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8}}>
        <Pill label={label} tone={tone} style={pillStyle} />
        {isZoom || isOffline ? <Pill label={isZoom ? 'Zoom' : 'Offline'} style={pillStyle} /> : null}
      </View>
      <T variant="label">{item?.title || label}</T>
      <T variant="caption" style={{marginTop: 3, color: palette.body}}>
        {[meetingWhen(item), isZoom && item?.durationMin ? `${item.durationMin} min` : ''].filter(Boolean).join(' · ')}
      </T>
      {item?.remark ? (
        <T variant="caption" style={{marginTop: 8}}>
          {item.remark}
        </T>
      ) : null}
      {item?.url ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12}}>
          {isZoom ? <Button label="Start as host" size="sm" onPress={startAsHost} loading={starting} /> : null}
          <Button label="Join" size="sm" variant="soft" icon={Video} onPress={() => openMeetingUrl(item.url)} />
          <Button label="Share" size="sm" variant="outline" icon={Share2} onPress={() => shareMeeting(item)} />
        </View>
      ) : null}
    </ActivityItem>
  );
};

/** Follow-ups, meetings and demos of a lead in one list, last added first */
const ActivityList = ({
  followups,
  meetings,
  demos,
}: {
  followups: Followups[];
  meetings: LeadDemo[];
  demos: LeadDemo[];
}) => {
  const rows = [
    ...followups.map(item => ({createdAt: item?.createdAt, card: <FollowUpItem key={item?._id} item={item} />})),
    ...[...meetings, ...demos].map(item => ({
      createdAt: item?.createdAt,
      card: <MeetingItem key={item?._id} item={item} />,
    })),
  ].sort((a, b) => moment(b.createdAt).valueOf() - moment(a.createdAt).valueOf());
  return (
    <View style={{gap: 12}}>
      {size(rows) > 0 ? (
        rows.map(row => row.card)
      ) : (
        <EmptyState
          title="Nothing added yet"
          subtitle="Follow-ups, meetings and demos of this lead show here."
          icon={CalendarClock}
        />
      )}
    </View>
  );
};

export const callLogStatus: Record<string, string> = {
  ANSWERED: 'Answered',
  INVALID_NUMBER: 'Invalid Number',
  NO_ANSWER: 'No Answer',
  BUSY: 'Busy',
};

export const callLogStatusColors: Record<string, string> = {
  ANSWERED: 'green', // success
  INVALID_NUMBER: 'purple', // neutral / invalid
  NO_ANSWER: 'orange', // warning
  BUSY: 'red', // error / busy
};

/** Call status → pill tone (design-system colours) */
export const callLogStatusTone: Record<string, ToneName> = {
  ANSWERED: 'success',
  INVALID_NUMBER: 'neutral',
  NO_ANSWER: 'warn',
  BUSY: 'danger',
};

export const CallLogLists = ({callLogs}: {callLogs: Followups[]}) => {
  return (
    <View style={{gap: 12}}>
      {callLogs && size(callLogs) > 0 ? (
        callLogs.map((item: any) => {
          const tone = callLogStatusTone[item?.callStatus] ?? 'neutral';
          return (
            <ActivityItem key={item?._id} icon={PhoneCall} tone={tone} createdAt={item?.createdAt}>
              {callLogStatus[item?.callStatus] ? (
                <Pill label={callLogStatus[item?.callStatus]} tone={tone} style={{marginBottom: 8}} />
              ) : null}
              <T variant="caption">Remark</T>
              <T variant="label" style={{marginTop: 2, fontFamily: fonts.semibold}}>
                {item?.remark || '—'}
              </T>
              {item?.dateTime ? <NextDate value={item?.dateTime} /> : null}
            </ActivityItem>
          );
        })
      ) : (
        <EmptyState title="No Calllogs" icon={PhoneCall} />
      )}
    </View>
  );
};

/** Single detail row (kept for other callers; renders nothing when empty) */
export const LeadItemDetails = ({title, value, first}: {title: string; value: any; first?: boolean}) => {
  return value ? <InfoRow icon={leadFieldIcon[title] ?? Info} label={title} value={value} first={first} /> : null;
};

/* ---------------------------------------------------------------- forms */

export const CustomFieldsModal = ({
  toggleVisible,
  customFields,
}: {
  toggleVisible: () => void;
  customFields?: CustomField[];
}) => {
  return (
    <SheetCard title="All Details" onClose={toggleVisible} maxHeight="85%">
      <ScrollView style={{marginTop: 8}}>
        {customFields && size(customFields) > 0 ? (
          customFields.map((item, index) => (
            <View
              key={item._id}
              style={{paddingVertical: 12, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: palette.line}}>
              <T variant="caption" style={{textTransform: 'capitalize'}}>
                {index + 1}. {item.key?.replace(/_/g, ' ')}
              </T>
              <T variant="label" style={{marginTop: 3}}>
                {item.value}
              </T>
            </View>
          ))
        ) : (
          <T style={{paddingVertical: 12, color: palette.muted}}>No details available</T>
        )}
      </ScrollView>
    </SheetCard>
  );
};

/** "Assigned To" — starts on the signed-in staff, and stays with them if the staff list cannot load */
const AssignedToField = ({value, onChange}: {value: string; onChange: (id: string) => void}) => {
  const {user} = useSessionContext();
  const {data: staff, isLoading, isError} = getStaffList();
  if (isError) return null;
  const options = [
    {value: user?._id, label: `${user?.name || 'Me'} (me)`},
    ...(staff || []).filter(s => s._id !== user?._id).map(s => ({value: s._id, label: s.name})),
  ];
  return (
    <>
      <FieldLabel>Assigned To</FieldLabel>
      <SelectInput
        label="Assigned To"
        value={value}
        onChange={id => onChange(id || user?._id)}
        options={options}
        loading={isLoading}
        placeholder="Select Assigned To"
        style={fieldBox}
      />
    </>
  );
};

/** In status pe dated follow-up lagne se status nahi badalta — lead apni jagah (Follow-Up / Meeting) dikhti rahe */
const KEEP_STATUS_ON_FOLLOWUP: string[] = [
  LeadStatus.FOLLOWUP,
  LeadStatus.IN_PROCESS,
  LeadStatus.MEETING_SCHEDULED,
  LeadStatus.DEMO_SCHEDULED,
  LeadStatus.DEMO_DONE,
  LeadStatus.REGISTRATION_DONE,
  LeadStatus.CONVERTED,
];

/** Follow-Up tab in status ki leads dikhata hai (backend FOLLOWUP_STATUSES) */
const IN_FOLLOWUP_TAB: string[] = [LeadStatus.FOLLOWUP, LeadStatus.IN_PROCESS];

const AddFollowupModal = ({
  onClose,
  udpateLeadStatus,
  refresh,
  lead,
}: {
  onClose: () => void;
  udpateLeadStatus: (payload: any, options?: any) => void;
  refresh: () => void;
  lead: any;
}) => {
  const {user} = useSessionContext();

  const [isChecked, setIsChecked] = React.useState(false);
  const [showPicker, setShowPicker] = React.useState(false);
  const [date, setDate] = React.useState<any>();
  const [note, setNote] = React.useState<string>('');
  const [assignee, setAssignee] = React.useState<string>(user?._id);

  const {mutate, isPending} = addFollowup({
    onSuccess: () => {
      const dated = isChecked && !!date;
      const moveToFollowup = dated
        ? !KEEP_STATUS_ON_FOLLOWUP.includes(lead?.status)
        : lead?.status === LeadStatus.PENDING;
      // Lead ab Leads > Follow-Up ke kis hisse me milegi
      const today = moment();
      const section = date?.isSame(today, 'day') ? 'Today' : date?.isAfter(today) ? 'Upcoming' : 'Passed';
      const inTab = moveToFollowup || IN_FOLLOWUP_TAB.includes(lead?.status);
      const done = () =>
        showSuccessToast('Followup added', dated && inTab ? `See it in Leads > Follow-Up > ${section}` : undefined);

      if (moveToFollowup) {
        udpateLeadStatus(
          {id: lead?._id, status: LeadStatus.FOLLOWUP},
          {
            onSuccess: done,
            onError: () => showErrorToast('Followup added, but the lead status could not be changed'),
          },
        );
      } else {
        done();
      }
      refresh();
      onClose();
    },
    onError: () => showErrorToast('Could not add followup'),
  });

  const handleDateChange = (data: any) => {
    setDate(moment(data));
    setShowPicker(false);
  };

  const _onSubmit = () => {
    if (!note.trim()) return showErrorToast('Please enter remarks');
    // the backend stores `staffId`; `assignedTo` is what the admin panel sends
    let params: any = {leadId: lead?._id, remark: note.trim(), assignedTo: assignee, staffId: assignee};
    if (isChecked) {
      if (!date) return showErrorToast('Please select date time for followup');
      params = {...params, follow: true, dateTime: date.toDate()};
    }
    mutate(params);
  };
  return (
    <SheetCard title="Add Followup" subtitle={leadName(lead)} kind="followup" onClose={onClose}>
      <KeyboardScrollView style={{flexGrow: 0, flexShrink: 1}}>
        <Press
          accessibilityRole="checkbox"
          accessibilityState={{checked: isChecked}}
          onPress={() => setIsChecked(!isChecked)}
          style={{marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44}}>
          {isChecked ? (
            <CircleCheck size={22} color={palette.primary} />
          ) : (
            <Circle size={22} color={palette.faint} />
          )}
          <T variant="label">Need to follow?</T>
        </Press>

        {isChecked ? (
          <View>
            <FieldLabel>Next followup</FieldLabel>
            <DateField
              value={date ? date.format('DD MMM, YYYY hh:mm a') : undefined}
              onPress={() => setShowPicker(true)}
            />
          </View>
        ) : null}
        <FieldLabel required>Remarks</FieldLabel>
        <TextInput
          style={[fieldStyle, {height: 110}]}
          multiline
          placeholder="Enter remarks here"
          placeholderTextColor={palette.faint}
          value={note}
          onChangeText={setNote}
        />
        {canAssignFollowUp(user) ? <AssignedToField value={assignee} onChange={setAssignee} /> : null}
      </KeyboardScrollView>
      <Button label="Add Followup" onPress={_onSubmit} loading={isPending} style={{marginTop: 20}} />

      <DateTimePickerModal
        isVisible={showPicker}
        mode="datetime"
        onConfirm={handleDateChange}
        onCancel={() => setShowPicker(false)}
      />
    </SheetCard>
  );
};

/** Meeting jodne pe lead in stages se "Meeting Scheduled" me aati hai; aage wali stage peeche nahi jaati */
const BEFORE_MEETING: string[] = [
  LeadStatus.PENDING,
  LeadStatus.RINGING,
  LeadStatus.FOLLOWUP,
  LeadStatus.IN_PROCESS,
];

const MEETING_DURATIONS = [15, 30, 45, 60, 90];

/** Ek line me chhote options (type, duration) */
const OptionRow = <V extends string | number>({
  options,
  value,
  onChange,
}: {
  options: {label: string; value: V}[];
  value: V;
  onChange: (v: V) => void;
}) => (
  <View accessibilityRole="radiogroup" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
    {options.map(o => {
      const on = o.value === value;
      return (
        <Press
          key={String(o.value)}
          accessibilityRole="radio"
          accessibilityState={{checked: on}}
          onPress={() => onChange(o.value)}
          style={{
            height: 44,
            paddingHorizontal: 14,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            ...fieldBox,
            ...(on ? {backgroundColor: palette.ink, borderColor: palette.ink} : null),
          }}>
          <Text style={{fontFamily: fonts.semibold, fontSize: 13, color: on ? '#fff' : palette.body}}>{o.label}</Text>
        </Press>
      );
    })}
  </View>
);

const TextAction = ({label, onPress}: {label: string; onPress: () => void}) => (
  <Press accessibilityRole="button" onPress={onPress} hitSlop={10} style={{alignSelf: 'flex-start', marginTop: 10}}>
    <T variant="caption" color={palette.primaryText} style={{fontFamily: fonts.bold, fontSize: 13}}>
      {label}
    </T>
  </Press>
);

/**
 * Lead ka "Add Meeting" / "Add Demo". Org ka Zoom juda hai to link apne aap
 * banta hai (chaho to apna link bhi), nahi juda to link daalne ka box.
 */
const AddMeetingModal = ({
  isDemo = false,
  onClose,
  udpateLeadStatus,
  refresh,
  lead,
}: {
  isDemo?: boolean;
  onClose: () => void;
  udpateLeadStatus: (payload: any) => void;
  refresh: () => void;
  lead: any;
}) => {
  const {user} = useSessionContext();
  const kind: ActivityKind = isDemo ? 'demo' : 'meeting';
  const {label} = ACTIVITY[kind];
  const [showPicker, setShowPicker] = React.useState(false);
  const [date, setDate] = React.useState<moment.Moment>();
  const [note, setNote] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>(isDemo ? 'Demo set' : 'Meeting set');
  const [link, setLink] = React.useState<string>('');
  const [type, setType] = React.useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [duration, setDuration] = React.useState<number>(30);
  const [ownLink, setOwnLink] = React.useState(false);
  const [assignee, setAssignee] = React.useState<string>(user?._id);
  const [created, setCreated] = React.useState<LeadDemo>();

  // status na mile to link daalne wala form hi — meeting add karna na ruke
  const {data: zoomStatus, isLoading: zoomLoading} = getMeetingZoomStatus();
  const isOnline = type === 'ONLINE';
  const autoZoom = isOnline && !!zoomStatus?.connected && !ownLink;

  const {mutate, isPending} = addDemo({
    onSuccess: (response: LeadDemo) => {
      showSuccessToast(`${label} added successfully`);
      if (isDemo) {
        if (lead?.status === LeadStatus.PENDING)
          udpateLeadStatus({id: lead?._id, status: LeadStatus.DEMO_SCHEDULED});
      } else if (BEFORE_MEETING.includes(lead?.status)) {
        udpateLeadStatus({id: lead?._id, status: LeadStatus.MEETING_SCHEDULED});
      }
      refresh();
      // Zoom ka link abhi bana hai — yahin se lead ko bhej sake
      if (response?.zoom?.meetingId) setCreated(response);
      else onClose();
    },
    onError: (error: any) => showErrorToast(error?.data?.message || `Could not add the ${label.toLowerCase()}`),
  });

  const handleDateChange = (data: Date) => {
    setDate(moment(data));
    setShowPicker(false);
  };

  const _onSubmit = () => {
    const url = link.trim();
    if (!title.trim()) return showErrorToast('Please enter a title');
    if (!date) return showErrorToast('Please select date and time');
    if (isOnline && !autoZoom && !/^https?:\/\/\S+$/i.test(url))
      return showErrorToast(url ? 'The link must start with https://' : `Please enter the ${label.toLowerCase()} link`);
    const params: AddDemoParams = {
      leadId: lead?._id,
      remark: note.trim(),
      title: title.trim(),
      meetingtype: type,
      isDemo,
      staffId: assignee,
      dateTime: date.format('YYYY-MM-DD'),
      time: date.format('HH:mm'),
      ...(autoZoom ? {meetingSource: 'ZOOM', durationMin: duration} : {}),
      ...(isOnline && !autoZoom ? {meetingSource: 'MANUAL', url} : {}),
    };
    mutate(params);
  };

  if (created) {
    return (
      <SheetCard title="Zoom meeting created" subtitle={leadName(lead)} kind={kind} onClose={onClose}>
        <T style={{marginTop: 6, color: palette.muted}}>{meetingWhen(created)}</T>
        <View style={{marginTop: 14, padding: 14, borderRadius: 14, ...fieldBox}}>
          <Text selectable style={{fontFamily: fonts.medium, fontSize: 13, color: palette.text}}>
            {created.url}
          </Text>
        </View>
        <Button
          label="Share link with lead"
          icon={Share2}
          onPress={() => shareMeeting(created)}
          style={{marginTop: 20}}
        />
        <Button label="Done" variant="outline" onPress={onClose} style={{marginTop: 10}} />
      </SheetCard>
    );
  }

  return (
    <SheetCard title={`Add ${label}`} subtitle={leadName(lead)} kind={kind} onClose={onClose}>
      <KeyboardScrollView style={{flexGrow: 0, flexShrink: 1}}>
        <FieldLabel>Title</FieldLabel>
        <View style={{justifyContent: 'center'}}>
          <TextInput
            style={[fieldStyle, {paddingLeft: 42}]}
            multiline
            placeholder="Enter Title"
            placeholderTextColor={palette.faint}
            value={title}
            onChangeText={setTitle}
          />
          <View pointerEvents="none" style={{position: 'absolute', left: 14, top: 14}}>
            <Type size={18} color={palette.muted} />
          </View>
        </View>

        {isDemo ? null : (
          <>
            <FieldLabel>Meeting type</FieldLabel>
            <OptionRow
              options={[
                {label: 'Online', value: 'ONLINE'},
                {label: 'Offline', value: 'OFFLINE'},
              ]}
              value={type}
              onChange={setType}
            />
          </>
        )}

        <FieldLabel>Date & time</FieldLabel>
        <DateField
          value={date ? date.format('DD MMM, YYYY hh:mm a') : undefined}
          onPress={() => setShowPicker(true)}
        />

        {isOnline && zoomLoading ? (
          <ActivityIndicator color={palette.primary} style={{marginTop: 20}} />
        ) : null}

        {isOnline && !zoomLoading && autoZoom ? (
          <>
            <FieldLabel>Duration</FieldLabel>
            <OptionRow
              options={MEETING_DURATIONS.map(d => ({label: `${d} min`, value: d}))}
              value={duration}
              onChange={setDuration}
            />
            <View
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 16,
                flexDirection: 'row',
                gap: 12,
                ...fieldBox,
              }}>
              <Video size={20} color={palette.primaryText} />
              <View style={{flex: 1, minWidth: 0}}>
                <T variant="label">Zoom link is created automatically</T>
                <T variant="caption" style={{marginTop: 2}}>
                  {`You get the link as soon as you save.${
                    zoomStatus?.plan === 'BASIC' ? ' Free Zoom plan: meetings stop at 40 minutes.' : ''
                  }`}
                </T>
                <TextAction label="Use my own link" onPress={() => setOwnLink(true)} />
              </View>
            </View>
          </>
        ) : null}

        {isOnline && !zoomLoading && !autoZoom ? (
          <>
            <FieldLabel>{`${label} link`}</FieldLabel>
            <View style={{justifyContent: 'center'}}>
              <TextInput
                style={[fieldStyle, {paddingLeft: 42}]}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="Paste the Zoom or Google Meet link"
                placeholderTextColor={palette.faint}
                value={link}
                onChangeText={setLink}
              />
              <View pointerEvents="none" style={{position: 'absolute', left: 14, top: 14}}>
                <Link size={18} color={palette.muted} />
              </View>
            </View>
            {zoomStatus?.connected ? (
              <TextAction label="Create Zoom link automatically" onPress={() => setOwnLink(false)} />
            ) : null}
          </>
        ) : null}

        <AssignedToField value={assignee} onChange={setAssignee} />

        <FieldLabel>Remark</FieldLabel>
        <TextInput
          style={[fieldStyle, {height: 80}]}
          multiline
          placeholder="Enter remark"
          placeholderTextColor={palette.faint}
          value={note}
          onChangeText={setNote}
        />
      </KeyboardScrollView>
      <Button
        label={`Add ${label}`}
        onPress={_onSubmit}
        loading={isPending}
        disabled={isOnline && zoomLoading}
        style={{marginTop: 20}}
      />

      <DateTimePickerModal
        isVisible={showPicker}
        mode="datetime"
        minimumDate={autoZoom ? new Date() : undefined}
        onConfirm={handleDateChange}
        onCancel={() => setShowPicker(false)}
      />
    </SheetCard>
  );
};

const toneDot = (tone: ToneName) => tones[tone].solid;

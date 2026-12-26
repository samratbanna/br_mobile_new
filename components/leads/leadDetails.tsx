import React, {useMemo, useState} from 'react';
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
  Sparkles,
  StickyNote,
  ThumbsDown,
  Type,
  UserRound,
  Users,
  X,
} from 'lucide-react-native';
import {findIndex, size} from 'lodash';
import {Linking, Pressable, Text, TextInput, TextStyle, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  getFollowUps,
  addFollowup,
  updateLead,
  getAllCallLogList,
  getAllDemoList,
  addCallLog,
  addDemo,
} from '~/services/lead.service';
import moment from 'moment';
import {showErrorToast, showSuccessToast} from '~/lib/Toast';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Modal from 'react-native-modal';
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

/** Shared input look for the lead forms */
export const fieldStyle: TextStyle = {
  width: '100%',
  backgroundColor: palette.field,
  borderRadius: 14,
  paddingHorizontal: 14,
  paddingVertical: 13,
  fontFamily: fonts.medium,
  fontSize: 14,
  color: palette.text,
  textAlignVertical: 'top',
};

/** Field label above an input */
const FieldLabel = ({children}: {children: string}) => (
  <T variant="caption" style={{marginBottom: 6, marginTop: 14, color: palette.body}}>
    {children}
  </T>
);

/** Tappable field that opens the date-time picker */
const DateField = ({value, onPress}: {value?: string; onPress: () => void}) => (
  <Press
    accessibilityRole="button"
    accessibilityLabel="Select date and time"
    onPress={onPress}
    style={({pressed}) => ({
      backgroundColor: palette.field,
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
  children,
}: {
  isVisible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) => (
  <Modal
    testID={'modal'}
    isVisible={isVisible}
    backdropColor={palette.ink}
    backdropOpacity={0.5}
    animationIn="slideInUp"
    animationOut="slideOutDown"
    onBackdropPress={onClose}
    onBackButtonPress={onClose}
    avoidKeyboard
    useNativeDriverForBackdrop
    style={{margin: 0, justifyContent: 'flex-end'}}>
    {children}
  </Modal>
);

/** White sheet body with grabber, title and close button */
const SheetCard = ({
  title,
  onClose,
  children,
  maxHeight,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: `${number}%`;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: palette.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: insets.bottom + 20,
        maxHeight,
      }}>
      <View style={{alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: palette.line, marginBottom: 12}} />
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
        <T variant="title" style={{fontSize: 20}}>
          {title}
        </T>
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

type DetailTab = 'details' | 'followup' | 'demo' | 'calls';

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
 * Presentation of a lead (header, details, activity, action bar with stage).
 * Data + mutations stay in the caller (LeadDetails / LeadDetails-from-id).
 */
export const LeadDetailView = ({
  lead,
  statusIndex,
  onSelectStatus,
  fields,
  phoneNumber,
  whatsAppNumber,
  followups,
  demoList,
  callLogs,
  onAddFollowup,
  onAddDemo,
  onAddCallLog,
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
  followups: Followups[];
  demoList: LeadDemo[];
  callLogs: Followups[];
  onAddFollowup: () => void;
  onAddDemo: () => void;
  onAddCallLog: () => void;
  onViewAllDetails?: () => void;
  onBack?: () => void;
  children?: React.ReactNode;
}) => {
  const [tab, setTab] = useState<DetailTab>('details');
  const name = lead?.ownerName || lead?.schoolName || 'Lead';
  const contactLine = [lead?.ownerName ? lead?.schoolName : null, lead?.contact].filter(Boolean).join(' · ');
  const [stageOpen, setStageOpen] = useState(false);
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
            {label: 'Demos', value: 'demo'},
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
          <>
            <SectionHeader title="Followup List" action="Add Followup" onAction={onAddFollowup} />
            <FollowUpList followups={followups || []} />
          </>
        ) : null}
        {tab === 'demo' ? (
          <>
            <SectionHeader title="Demo List" action="Add Demo" onAction={onAddDemo} />
            <DemoList demoList={demoList || []} />
          </>
        ) : null}
        {tab === 'calls' ? (
          <>
            <SectionHeader title="Call Logs List" action="Add Call Log" onAction={onAddCallLog} />
            <CallLogLists callLogs={callLogs || []} />
          </>
        ) : null}
      </Screen>

      <ActionBar>
        <StageButton status={shownStatus} onPress={isConverted ? undefined : () => setStageOpen(true)} />
        <BarAction icon={CalendarClock} label="Add Follow-up" onPress={onAddFollowup} highlight />
      </ActionBar>

      <LeadSheet isVisible={stageOpen} onClose={() => setStageOpen(false)}>
        <StageSheet
          current={shownStatus}
          onClose={() => setStageOpen(false)}
          onSubmit={status => {
            setStageOpen(false);
            onSelectStatus(LEAD_STATUS_LIST.indexOf(status));
          }}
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
  const [isVisible, setIsVisible] = useState(false);
  const toggleVisible = () => setIsVisible(!isVisible);
  //
  const [demoVisible, setDemoVisible] = useState(false);
  const toggleDemoVisible = () => setDemoVisible(!demoVisible);
  //
  const [callLogVisible, setcallLogVisible] = useState(false);
  const togglecallLogVisible = () => setcallLogVisible(!callLogVisible);
  //
  const [customFieldsVisible, setCustomFieldsVisible] = useState(false);
  const toggleCustomFieldsVisible = () =>
    setCustomFieldsVisible(!customFieldsVisible);

  const leadList = useMemo(
    () => categorizedLeads[selectedCategory],
    [isPending],
  );
  const lead = useMemo(
    () => leadList.at(selectedLeadIndex),
    [isPending, selectedLeadIndex],
  );

  const {data: followups, refetch} = getFollowUps({leadId: lead?._id});
  const {data: callLogList, refetch: refetchCallLog} = getAllCallLogList({
    leadId: lead?._id,
  });
  const {data: demoList, refetch: refetchDemoList} = getAllDemoList({
    leadId: lead?._id,
    isDemo: true,
  });

  const {mutate: udpateLeadStatus, isPending} = updateLead({
    onSuccess: (response: any) => {
      const findSelectedIndex = findIndex(
        LEAD_STATUS_LIST,
        s => s == response?.status,
      );
      console.log('findSelectedIndex', findSelectedIndex);

      if (findSelectedIndex > 0) setSelectedIndex(findSelectedIndex);
      updateLeadStatus(selectedCategory, lead?._id, response?.status);
      refetch();
      showSuccessToast('status updated');
    },
    onError: (error: Error) => {},
  });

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
      followups={followups || []}
      demoList={demoList || []}
      callLogs={callLogList || []}
      onAddFollowup={toggleVisible}
      onAddDemo={toggleDemoVisible}
      onAddCallLog={togglecallLogVisible}
      onViewAllDetails={
        lead?.customFields && size(lead.customFields) > 0 ? toggleCustomFieldsVisible : undefined
      }
      onBack={onBack}>
      <LeadSheet isVisible={isVisible} onClose={toggleVisible}>
        <ModalContent
          toggleVisible={toggleVisible}
          setIsVisible={setIsVisible}
          lead={lead}
          refetch={refetch}
          updateLeadPending={isPending}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={demoVisible} onClose={toggleDemoVisible}>
        <AddDemoModal
          toggleVisible={toggleDemoVisible}
          setIsVisible={setDemoVisible}
          lead={lead}
          refetch={refetchDemoList}
          updateLeadPending={isPending}
          udpateLeadStatus={udpateLeadStatus}
        />
      </LeadSheet>
      <LeadSheet isVisible={callLogVisible} onClose={togglecallLogVisible}>
        <AddCallLogModal
          toggleVisible={togglecallLogVisible}
          setIsVisible={setcallLogVisible}
          lead={lead}
          refetch={refetchCallLog}
        />
      </LeadSheet>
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

const ActivityItem = ({
  icon,
  tone,
  children,
  createdAt,
}: {
  icon: LucideIcon;
  tone: ToneName;
  children: React.ReactNode;
  createdAt?: string;
}) => (
  <Card style={{flexDirection: 'row', gap: 12, padding: 16}}>
    <IconTile icon={icon} tone={tone} size={40} />
    <View style={{flex: 1, minWidth: 0}}>
      {children}
      <T variant="caption" style={{marginTop: 8, color: palette.faint}}>
        {fmt(createdAt)}
      </T>
    </View>
  </Card>
);

export const FollowUpList = ({followups}: {followups: Followups[]}) => {
  return (
    <View style={{gap: 12}}>
      {followups && size(followups) > 0 ? (
        followups.map((item: any) => {
          return (
            <ActivityItem key={item?._id} icon={MessageSquareText} tone="info" createdAt={item?.createdAt}>
              <T variant="caption">Remark</T>
              <T variant="label" style={{marginTop: 2, fontFamily: fonts.semibold}}>
                {item?.remark || '—'}
              </T>
              {item?.dateTime ? <NextDate value={item?.dateTime} /> : null}
            </ActivityItem>
          );
        })
      ) : (
        <EmptyState title="No follow-ups yet" subtitle="Add a follow-up to plan the next touchpoint." icon={CalendarClock} />
      )}
    </View>
  );
};

export const DemoList = ({demoList}: {demoList: LeadDemo[]}) => {
  return (
    <View style={{gap: 12}}>
      {demoList && size(demoList) > 0 ? (
        demoList.map((item: any) => {
          return (
            <ActivityItem key={item?._id} icon={Presentation} tone="warn" createdAt={item?.createdAt}>
              <T variant="caption">Title</T>
              <T variant="label" style={{marginTop: 2}}>
                {item?.title || '—'}
              </T>
              {item?.dateTime ? <NextDate value={item?.dateTime} /> : null}
            </ActivityItem>
          );
        })
      ) : (
        <EmptyState title="No Demo Scheduled" icon={Presentation} />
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

export const ModalContent = ({toggleVisible, udpateLeadStatus, refetch, lead}: any) => {
  const {user} = useSessionContext();

  const [isChecked, setIsChecked] = React.useState(false);
  const [showPicker, setShowPicker] = React.useState(false);
  const [date, setDate] = React.useState<any>();
  const [note, setNote] = React.useState<string>('');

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
      refetch();
      toggleVisible();
    },
    onError: () => showErrorToast('Could not add followup'),
  });

  const handleDateChange = (data: any) => {
    setDate(moment(data));
    setShowPicker(false);
  };

  const _onSubmit = () => {
    let params: any = {leadId: lead?._id, remark: note, assignedTo: user?._id};
    if (isChecked) {
      if (!date) return showErrorToast('Please select date time for followup');
      params = {...params, follow: true, dateTime: date.toDate()};
    }
    mutate(params);
  };
  return (
    <SheetCard title="Add Followup" onClose={toggleVisible}>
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
        <T variant="label">Need Followup</T>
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
      <FieldLabel>Remark</FieldLabel>
      <TextInput
        style={[fieldStyle, {height: 110}]}
        multiline
        placeholder="Enter remark"
        placeholderTextColor={palette.faint}
        value={note}
        onChangeText={setNote}
      />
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

export const AddDemoModal = ({toggleVisible, udpateLeadStatus, refetch, lead}: any) => {
  const {user} = useSessionContext();
  const [isChecked, setIsChecked] = React.useState(false);
  const [showPicker, setShowPicker] = React.useState(false);
  const [date, setDate] = React.useState<any>();
  const [note, setNote] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>('');
  const [link, setLink] = React.useState<string>('');

  const {mutate, isPending} = addDemo({
    onSuccess: (response: any) => {
      showSuccessToast('Followup added successfully');
      if (lead?.status === 'PENDING')
        udpateLeadStatus({id: lead?._id, status: 'DEMO_SCHEDULED'});
      toggleVisible();
      refetch();
    },
    onError: (error: Error) => {},
  });
  console.log('date', date);

  const handleDateChange = (data: any) => {
    setDate(moment(data));
    setShowPicker(false);
  };

  const _onSubmit = () => {
    if (title && link && date) {
      let params: any = {
        leadId: lead?._id,
        remark: note,
        title,
        url: link,
        meetingtype: 'ONLINE',
        isDemo: true,
        assignedTo: user?._id,
        staffId: user?._id,
        dateTime: date?.format('YYYY-MM-DD'),
        time: date?.format('hh:mm a'),
      };
      mutate(params);
    } else {
      showErrorToast('All fields are mendatory');
    }
  };
  return (
    <SheetCard title="Add Demo" onClose={toggleVisible}>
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
      <FieldLabel>Demo link</FieldLabel>
      <View style={{justifyContent: 'center'}}>
        <TextInput
          style={[fieldStyle, {paddingLeft: 42}]}
          multiline
          autoCapitalize="none"
          placeholder="Enter Demo Link"
          placeholderTextColor={palette.faint}
          value={link}
          onChangeText={setLink}
        />
        <View pointerEvents="none" style={{position: 'absolute', left: 14, top: 14}}>
          <Link size={18} color={palette.muted} />
        </View>
      </View>
      <FieldLabel>Date & time</FieldLabel>
      <DateField
        value={date ? date.format('DD MMM, YYYY hh:mm a') : undefined}
        onPress={() => setShowPicker(true)}
      />
      <Button label="Add Demo" onPress={_onSubmit} loading={isPending} style={{marginTop: 20}} />

      <DateTimePickerModal
        isVisible={showPicker}
        mode="datetime"
        onConfirm={handleDateChange}
        onCancel={() => setShowPicker(false)}
      />
    </SheetCard>
  );
};

const CALL_STATUSES = ['ANSWERED', 'INVALID_NUMBER', 'NO_ANSWER', 'BUSY'];

export const AddCallLogModal = ({toggleVisible, refetch, lead}: any) => {
  const {user} = useSessionContext();
  const [showPicker, setShowPicker] = React.useState(false);
  const [date, setDate] = React.useState<any>();
  const [note, setNote] = React.useState<string>('');
  const [selectedIndex, setSelectedIndex] = React.useState<any>();

  const {mutate, isPending: updateLeadPending} = addCallLog({
    onSuccess: (response: any) => {
      refetch();
      toggleVisible();
    },
    onError: (error: Error) => {},
  });

  const handleDateChange = (data: any) => {
    setDate(moment(data));
    setShowPicker(false);
  };

  const _onSubmit = () => {
    if (selectedIndex && note) {
      let params: any = {
        assignedTo: user?._id,
        callStatus: selectedIndex,
        leadId: lead?._id,
        remark: note,
      };
      mutate(params);
    } else {
      showErrorToast('All Fields are mendatory');
    }
  };
  return (
    <SheetCard title="Add Call Log" onClose={toggleVisible}>
      <FieldLabel>Call status</FieldLabel>
      <View accessibilityRole="radiogroup" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {CALL_STATUSES.map(s => {
          const on = selectedIndex === s;
          const tone = callLogStatusTone[s];
          return (
            <Press
              key={s}
              accessibilityRole="radio"
              accessibilityState={{selected: on}}
              onPress={() => setSelectedIndex(s)}
              style={{
                height: 44,
                paddingHorizontal: 14,
                borderRadius: 13,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: on ? palette.ink : palette.field,
              }}>
              {on ? <Check size={15} color="#fff" /> : <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: toneDot(tone)}} />}
              <Text style={{fontFamily: fonts.semibold, fontSize: 13, color: on ? '#fff' : palette.body}}>
                {callLogStatus[s]}
              </Text>
            </Press>
          );
        })}
      </View>
      <FieldLabel>Remark</FieldLabel>
      <TextInput
        style={[fieldStyle, {height: 110}]}
        multiline
        placeholder="Enter remark"
        placeholderTextColor={palette.faint}
        value={note}
        onChangeText={setNote}
      />
      <Button label="Add Call Log" onPress={_onSubmit} loading={updateLeadPending} style={{marginTop: 20}} />

      <DateTimePickerModal
        isVisible={showPicker}
        mode="datetime"
        onConfirm={handleDateChange}
        onCancel={() => setShowPicker(false)}
      />
    </SheetCard>
  );
};

const toneDot = (tone: ToneName) => tones[tone].solid;

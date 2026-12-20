import React from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {Image} from 'expo-image';
import {
  Award,
  BadgeCheck,
  Building2,
  ChevronRight,
  Download,
  FileText,
  Gift,
  KeyRound,
  LogOut,
  LucideIcon,
  Mail,
  Phone,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react-native';
import {map, size} from 'lodash';
import {useSessionContext} from '~/providers/session/ctx';
import {getRewards} from '~/services';
import {useResourceLibrary} from '~/services/training.service';
import {useOpenResource} from '~/components/training/ResourceList';
import {useReferralMe} from '~/services/referral.service';
import {openUrl} from '~/constants/helper';
import {APP_CONFIG} from '~/lib/appConfig';
import {Button, Card, IconTile, InfoRow, InkHeader, Screen, SectionHeader, T} from '~/components/ds';
import {fonts, initialsOf, palette, tones, ToneName} from '~/lib/theme';

export default function UpdatesScreen() {
  return <Profile />;
}

/**
 * Profile — Home ke avatar se khulta hai (tab bar me nahi). Drawer ab
 * reachable nahi, isliye Privacy policy + Log out yahin hain.
 */
export const Profile = () => {
  const router = useRouter();
  const {user, organization} = useSessionContext();
  const referral = useReferralMe(!!user?._id);
  const {data: resources} = useResourceLibrary();
  const {data: rewards} = getRewards({});

  const roleLine = [user?.role?.name, organization?.name].filter(Boolean).join(' · ');
  const stats: {value: string; label: string}[] = [
    {value: String(size(resources || [])), label: 'Resources'},
    {value: String(size(rewards || [])), label: 'Rewards'},
  ];
  if (referral.data?.enabled && referral.data?.code) {
    stats.push({value: String(referral.data.code), label: 'Partner code'});
  } else if (user?.role?.name) {
    stats.push({value: String(user.role.name), label: 'Role'});
  }

  return (
    <Screen
      scroll
      header={
        <InkHeader onBack={() => (router.canGoBack() ? router.back() : router.navigate('/'))} overlap={46}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18}}>
            <AvatarImage />
            <View style={{flex: 1, minWidth: 0}}>
              <T variant="title" color="#fff" numberOfLines={1} style={{fontSize: 21, textTransform: 'capitalize'}}>
                {user?.name}
              </T>
              {roleLine ? (
                <T variant="caption" color={palette.inkMuted} numberOfLines={1} style={{marginTop: 3, fontSize: 13}}>
                  {roleLine}
                </T>
              ) : null}
              {user?.contact ? (
                <T variant="caption" color={palette.inkMuted} numberOfLines={1} style={{marginTop: 2, fontSize: 13}}>
                  {user.contact}
                </T>
              ) : null}
            </View>
          </View>
        </InkHeader>
      }
      contentStyle={{marginTop: -46, gap: 14}}>
      {/* Stats — sirf wahi numbers jo already hain */}
      <Card style={{flexDirection: 'row', paddingVertical: 16, paddingHorizontal: 4}}>
        {stats.map((s, i) => (
          <React.Fragment key={s.label}>
            {i > 0 ? <View style={{width: 1, backgroundColor: palette.line}} /> : null}
            <View style={{flex: 1, alignItems: 'center', paddingHorizontal: 6}}>
              <Text style={st.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {s.value}
              </Text>
              <Text style={st.statLabel} numberOfLines={1}>
                {s.label}
              </Text>
            </View>
          </React.Fragment>
        ))}
      </Card>

      <OrganizationBanner />
      <MyAttendance />
      <ReferEarn enabled={!!referral.data?.enabled} />
      <Files items={resources || []} />
      <Rewards data={rewards} />
      <Credentials />
      <Others />
    </Screen>
  );
};

/** Group label above a menu card */
const GroupLabel = ({title, action, onAction}: {title: string; action?: string; onAction?: () => void}) => (
  <SectionHeader title={title} action={action} onAction={onAction} style={{marginTop: 8, paddingHorizontal: 4}} />
);

/** Refer & Earn — sirf referral partner ko */
const ReferEarn = ({enabled}: {enabled: boolean}) => {
  const router = useRouter();
  if (!enabled) return null;
  return (
    <>
      <GroupLabel title="Refer & Earn" />
      <Card padded={false} style={st.menu}>
        <CardTab
          icon={Gift}
          tone="success"
          title={'My referral link & earnings'}
          value={'Open'}
          onPress={() => router.push('/screens/referral')}
          first
        />
        <CardTab
          icon={Users}
          tone="info"
          title={'My leads'}
          value={'View'}
          onPress={() => router.push('/screens/referral/leads')}
        />
        <CardTab
          icon={Wallet}
          tone="warn"
          title={'Wallet & payouts'}
          value={'View'}
          onPress={() => router.push('/screens/referral/wallet')}
        />
      </Card>
    </>
  );
};

/** Org ki Resources library (purana "Files") — pehli kuch files, baaki "View all" me */
const Files = ({items}: {items: any[]}) => {
  const router = useRouter();
  const openResource = useOpenResource();
  return size(items) > 0 ? (
    <>
      <GroupLabel
        title="Resources"
        action={size(items) > 4 ? `View all (${items.length})` : undefined}
        onAction={() => router.push('/screens/resources')}
      />
      <Card padded={false} style={st.menu}>
        {map(items.slice(0, 4), (d: any, i: number) => {
          const viewable = ['PDF', 'IMAGE'].includes(d?.type);
          return (
            <CardTab
              key={d?._id}
              icon={viewable ? FileText : Download}
              tone="info"
              title={d?.title}
              value={viewable ? 'View' : 'Download'}
              onPress={() => openResource(d)}
              first={i === 0}
            />
          );
        })}
      </Card>
    </>
  ) : null;
};

const Rewards = ({data}: {data: any}) => {
  const router = useRouter();
  return data && size(data) > 0 ? (
    <>
      <GroupLabel title="Rewards" />
      <Card padded={false} style={st.menu}>
        {map(data, (d: any, i: number) => (
          <CardTab
            key={d?._id || i}
            icon={Award}
            tone="pink"
            title={d?.title}
            value={'View'}
            onPress={() =>
              router.push({
                pathname: '/(app)/(drawer)/screens/documentViewer',
                params: {uri: d?.image},
              })
            }
            first={i === 0}
          />
        ))}
      </Card>
    </>
  ) : null;
};

/** Personal info — contact, email, role */
const MyAttendance = () => {
  const {user} = useSessionContext();
  return (
    <>
      <GroupLabel title="Personal Info" />
      <Card style={{paddingVertical: 6}}>
        <InfoRow icon={Phone} label="Contact" value={user?.contact} first />
        {user?.email ? <InfoRow icon={Mail} label="Email" value={user?.email} /> : null}
        <InfoRow icon={BadgeCheck} label="Role" value={user?.role?.name} />
      </Card>
    </>
  );
};

/** Other — privacy policy (pehle drawer me tha) */
const Others = () => {
  const {logout} = useSessionContext();

  const _onLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Logout', onPress: () => logout()},
    ]);
  };

  return (
    <>
      <GroupLabel title="Other" />
      <Card padded={false} style={st.menu}>
        <CardTab
          icon={ShieldCheck}
          tone="neutral"
          title="Privacy policy"
          onPress={() => openUrl(APP_CONFIG.privacyPolicyUrl)}
          first
        />
      </Card>
      <Button label="Log out" variant="danger" icon={LogOut} onPress={_onLogout} style={{marginTop: 8}} />
      <Text style={st.version}>
        Version {APP_CONFIG.version}
        {APP_CONFIG.buildNumber ? ` (${APP_CONFIG.buildNumber})` : ''}
      </Text>
    </>
  );
};

/** Credentials — username / password (account settings) */
const Credentials = () => {
  const router = useRouter();
  return (
    <>
      <GroupLabel title="Credentials" />
      <Card padded={false} style={st.menu}>
        <CardTab
          icon={KeyRound}
          tone="neutral"
          title="Username & password"
          onPress={() => router.push('/account-settings')}
          first
        />
      </Card>
    </>
  );
};

const OrganizationBanner = () => {
  const {organization} = useSessionContext();

  if (!organization) {
    return null;
  }

  return (
    <Card style={{flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16}}>
      {organization?.logo ? (
        <Image style={st.orgLogo} source={{uri: organization.logo}} contentFit={'contain'} />
      ) : (
        <IconTile icon={Building2} tone="success" size={48} />
      )}
      <View style={{flex: 1, minWidth: 0}}>
        <T variant="caption">Organization</T>
        <T variant="label" style={{fontSize: 15, marginTop: 1}} numberOfLines={1}>
          {organization?.name}
        </T>
      </View>
      {organization?.plan ? <Text style={st.plan}>{String(organization.plan).toLowerCase()}</Text> : null}
    </Card>
  );
};

const AvatarImage = () => {
  const {user} = useSessionContext();
  if (user?.avatar?.image) {
    return (
      <View style={st.avatarRing}>
        <Image style={st.avatarImg} source={{uri: user?.avatar?.image}} contentFit={'cover'} />
      </View>
    );
  }
  return (
    <View style={st.avatarRing}>
      <View style={[st.avatarImg, {backgroundColor: palette.highlight, alignItems: 'center', justifyContent: 'center'}]}>
        <Text style={{fontFamily: fonts.extrabold, fontSize: 24, color: palette.onHighlight}}>
          {initialsOf(user?.name)}
        </Text>
      </View>
    </View>
  );
};

interface param {
  icon: LucideIcon;
  tone?: ToneName;
  title: string;
  value?: string;
  onPress: () => void;
  first?: boolean;
}

/** Menu row: tinted icon tile · title · value/chevron */
export const CardTab = ({icon, tone = 'neutral', title, onPress, value, first}: param) => {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({pressed}) => [st.row, !first && st.rowBorder, pressed && {opacity: 0.7}]}>
      <IconTile icon={icon} tone={tone} size={38} />
      <Text style={st.rowTitle} numberOfLines={1}>
        {title}
      </Text>
      {value ? <Text style={st.rowValue}>{value}</Text> : null}
      <ChevronRight size={18} color={palette.faint} />
    </Pressable>
  );
};

const st = StyleSheet.create({
  statValue: {fontFamily: fonts.extrabold, fontSize: 19, color: palette.text},
  statLabel: {fontFamily: fonts.bold, fontSize: 11, color: palette.muted, marginTop: 2},
  menu: {paddingHorizontal: 16},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 11},
  rowBorder: {borderTopWidth: 1, borderTopColor: palette.line},
  rowTitle: {flex: 1, fontFamily: fonts.bold, fontSize: 14, color: palette.text},
  rowValue: {fontFamily: fonts.semibold, fontSize: 13, color: palette.muted},
  orgLogo: {height: 48, width: 48, borderRadius: 16, backgroundColor: palette.field},
  plan: {
    fontFamily: fonts.extrabold,
    fontSize: 11,
    color: tones.success.fg,
    backgroundColor: tones.success.bg,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  avatarRing: {
    width: 80,
    height: 80,
    borderRadius: 28,
    padding: 4,
    backgroundColor: palette.inkSoft,
  },
  avatarImg: {width: 72, height: 72, borderRadius: 24},
  version: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: palette.faint,
    marginTop: 4,
  },
});

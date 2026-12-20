import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {Href, useRouter} from 'expo-router';
import {AtSign, Bell, Building2, ChevronRight, KeyRound, LucideIcon} from 'lucide-react-native';
import {useSessionContext} from '~/providers/session/ctx';
import {Card, GlassButton, IconTile, InkHeader, Screen} from '~/components/ds';
import {fonts, palette, ToneName} from '~/lib/theme';

const Settings: {id: number; title: string; routeName: Href}[] = [
  {
    id: 1,
    title: 'Change Username',
    routeName: '/screens/settings/usernameChange',
  },
  {
    id: 2,
    title: 'Change Password',
    routeName: '/screens/settings/passwordChange',
  },
];

const ICONS: Record<number, {icon: LucideIcon; tone: ToneName}> = {
  1: {icon: AtSign, tone: 'info'},
  2: {icon: KeyRound, tone: 'warn'},
  3: {icon: Building2, tone: 'success'},
};

export default function AccountSetting() {
  const router = useRouter();
  const {isOrgAdmin} = useSessionContext();

  const settings = isOrgAdmin
    ? [
        ...Settings,
        {
          id: 3,
          title: 'Organization',
          routeName: '/screens/organization' as Href,
        },
      ]
    : Settings;

  return (
    <Screen
      scroll
      bottomInset={40}
      header={
        <InkHeader
          title={'Account Settings'}
          onBack={() => router.back()}
          right={
            <GlassButton
              icon={Bell}
              label="Notifications"
              onPress={() => router.navigate('/screens/notification/notification')}
            />
          }
        />
      }
      contentStyle={{paddingTop: 16}}>
      <Card padded={false} style={{paddingHorizontal: 16}}>
        {settings?.map((item, i) => {
          const meta = ICONS[item.id] || {icon: KeyRound, tone: 'neutral' as ToneName};
          return (
            <Pressable
              key={item?.id}
              accessibilityRole="button"
              onPress={() => router.navigate(item?.routeName)}
              style={({pressed}) => [st.row, i > 0 && st.rowBorder, pressed && {opacity: 0.7}]}>
              <IconTile icon={meta.icon} tone={meta.tone} size={38} />
              <Text style={st.title}>{item?.title}</Text>
              <ChevronRight size={18} color={palette.faint} />
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 12},
  rowBorder: {borderTopWidth: 1, borderTopColor: palette.line},
  title: {flex: 1, fontFamily: fonts.bold, fontSize: 15, color: palette.text},
});

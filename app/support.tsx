import React from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import {ChevronRight, Headset, LucideIcon, Mail, Phone} from 'lucide-react-native';
import {openUrl} from '~/constants/helper';
import Constants from 'expo-constants';
import {Card, IconTile, InkHeader, Screen, T} from '~/components/ds';
import {palette, ToneName} from '~/lib/theme';

interface ManifestExtra {
  supportNo: string;
  supportMail: string;
}

function SupportRow({
  icon,
  tone,
  title,
  subtitle,
  onPress,
}: {
  icon: LucideIcon;
  tone: ToneName;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={{flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72}}>
      <IconTile icon={icon} tone={tone} size={46} />
      <View style={{flex: 1, minWidth: 0}}>
        <T variant="label" style={{fontSize: 15}}>
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" style={{marginTop: 2, fontSize: 13}} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </View>
      <ChevronRight size={20} color={palette.faint} />
    </Card>
  );
}

export default function SupportScreen() {
  const router = useRouter();

  const {supportMail, supportNo} = (Constants.expoConfig?.extra ?? {}) as ManifestExtra;

  return (
    <Screen
      scroll
      bottomInset={32}
      header={
        <InkHeader title="Support" onBack={() => router.back()} overlap={24}>
          <View style={{alignItems: 'center', marginTop: 18, gap: 14}}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 24,
                backgroundColor: palette.inkSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Headset size={32} color={palette.highlight} strokeWidth={1.8} />
            </View>
            <T variant="title" color="#fff" style={{textAlign: 'center'}}>
              Hello, how can we help you?
            </T>
            <T style={{color: palette.inkMuted, textAlign: 'center'}}>
              Reach our team by phone or e-mail.
            </T>
          </View>
        </InkHeader>
      }>
      <View style={{marginTop: -24, gap: 12}}>
        <SupportRow
          icon={Phone}
          tone="success"
          title="Our 24*7 Customer Service"
          subtitle={supportNo || undefined}
          onPress={() => openUrl(`tel: ${supportNo}`)}
        />
        <SupportRow
          icon={Mail}
          tone="info"
          title="Send us an E-mail"
          subtitle={supportMail || undefined}
          onPress={() => openUrl(`mailto:${supportMail}`)}
        />
      </View>
    </Screen>
  );
}

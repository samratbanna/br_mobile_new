import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Globe, Link2, MessageCircle, QrCode, Share2, X} from 'lucide-react-native';
import Modal from 'react-native-modal';
import QRCode from 'react-native-qrcode-svg';
import {useSessionContext} from '~/providers/session/ctx';
import {
  BRAND,
  Btn,
  C,
  Card,
  F,
  leadInviteMessage,
  shareOnWhatsApp,
  shareText,
  siteInviteMessage,
  tint,
} from './ui';

/**
 * Referral ki apni links. `leadForm` = Contact Us form (bhara to lead isi
 * referral ke panel me), `site` = website (signup / kharid isi referral ka).
 * Links backend `referral/me` → `links` se (org ka custom domain / subdomain).
 */
export const ShareLinkCard = ({me, compact}: {me: any; compact?: boolean}) => {
  const {user} = useSessionContext();
  const [qrOpen, setQrOpen] = useState(false);
  const links = me?.links;
  const leadLink: string = links?.leadForm || '';
  const siteLink: string = links?.site || '';

  if (!leadLink) {
    return (
      <Card>
        <Text style={st.title}>Your referral link</Text>
        <Text style={st.sub}>
          Your link isn't ready yet. Ask your admin to set up the website for your organization.
        </Text>
      </Card>
    );
  }

  const leadMsg = leadInviteMessage(leadLink, user?.name);

  return (
    <Card style={{padding: 0, overflow: 'hidden'}}>
      <View style={st.top}>
        <View style={st.iconWrap}>
          <Link2 size={18} color={BRAND} />
        </View>
        <View style={{flex: 1}}>
          <Text style={st.title}>Your lead link</Text>
          <Text style={st.sub}>Whoever fills this form lands in your leads.</Text>
        </View>
        {me?.code ? (
          <View style={st.code}>
            <Text style={st.codeText}>{me.code}</Text>
          </View>
        ) : null}
      </View>

      <View style={st.linkRow}>
        <Pressable onPress={() => shareText(leadLink)} style={st.linkBox}>
          <Text style={st.linkText} numberOfLines={1}>
            {leadLink.replace(/^https?:\/\//, '')}
          </Text>
          <Share2 size={16} color={C.body} />
        </Pressable>
        <Pressable onPress={() => setQrOpen(true)} style={st.qrBtn} hitSlop={6}>
          <QrCode size={20} color={BRAND} />
        </Pressable>
      </View>

      <View style={st.actions}>
        <Btn
          label="WhatsApp"
          variant="whatsapp"
          icon={<MessageCircle size={18} color={C.white} />}
          onPress={() => shareOnWhatsApp(leadMsg)}
          style={{flex: 1}}
        />
        <Btn
          label="Share"
          variant="dark"
          icon={<Share2 size={18} color={C.white} />}
          onPress={() => shareText(leadMsg)}
          style={{flex: 1}}
        />
      </View>

      {!compact && siteLink ? (
        <Pressable onPress={() => shareText(siteInviteMessage(siteLink))} style={st.site}>
          <Globe size={16} color={C.body} />
          <View style={{flex: 1, marginLeft: 10}}>
            <Text style={st.siteTitle}>Share website link</Text>
            <Text style={st.siteSub} numberOfLines={1}>
              Sign-ups and purchases through it count as yours
            </Text>
          </View>
          <Share2 size={16} color={BRAND} />
        </Pressable>
      ) : null}

      <Modal
        isVisible={qrOpen}
        onBackdropPress={() => setQrOpen(false)}
        onBackButtonPress={() => setQrOpen(false)}
        style={{margin: 0, justifyContent: 'flex-end'}}>
        <View style={st.sheet}>
          <View style={st.sheetHead}>
            <Text style={st.title}>Scan to fill the form</Text>
            <Pressable onPress={() => setQrOpen(false)} hitSlop={10}>
              <X size={22} color={C.body} />
            </Pressable>
          </View>
          <Text style={st.sub}>Whoever scans and fills it lands in your leads.</Text>
          <View style={st.qrWrap}>
            <QRCode value={leadLink} size={220} color={C.ink} backgroundColor={C.white} quietZone={12} />
          </View>
          {me?.code ? <Text style={st.qrCode}>Code: {me.code}</Text> : null}
          <Btn
            label="Share link"
            variant="dark"
            icon={<Share2 size={18} color={C.white} />}
            onPress={() => shareText(leadMsg)}
            style={{marginTop: 16}}
          />
        </View>
      </Modal>
    </Card>
  );
};

const st = StyleSheet.create({
  top: {flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 12},
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: tint(BRAND, 0.1),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {fontFamily: F.bold, fontSize: 16, color: C.ink},
  sub: {fontFamily: F.medium, fontSize: 13, color: C.body, marginTop: 2},
  code: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: tint(BRAND, 0.5),
    backgroundColor: tint(BRAND, 0.06),
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  codeText: {fontFamily: F.bold, fontSize: 12, color: BRAND, letterSpacing: 0.5},
  linkRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16},
  qrBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tint(BRAND, 0.35),
    backgroundColor: tint(BRAND, 0.08),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: C.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  sheetHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  qrWrap: {
    alignSelf: 'center',
    marginTop: 20,
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  qrCode: {
    textAlign: 'center',
    marginTop: 12,
    fontFamily: F.bold,
    fontSize: 14,
    color: BRAND,
    letterSpacing: 0.5,
  },
  linkBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.soft,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  linkText: {flex: 1, fontFamily: F.semibold, fontSize: 14, color: C.ink},
  actions: {flexDirection: 'row', gap: 10, padding: 16},
  site: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: C.soft,
  },
  siteTitle: {fontFamily: F.semibold, fontSize: 14, color: C.ink},
  siteSub: {fontFamily: F.medium, fontSize: 12, color: C.body, marginTop: 1},
});

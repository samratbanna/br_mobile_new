import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Globe, Link2, MessageCircle, Share2, X} from 'lucide-react-native';
import Modal from 'react-native-modal';
import QRCode from 'react-native-qrcode-svg';
import {useSessionContext} from '~/providers/session/ctx';
import {Button, Card, IconButton, IconTile, T} from '~/components/ds';
import {fonts, palette, tones} from '~/lib/theme';
import {leadInviteMessage, shareOnWhatsApp, shareText, siteInviteMessage} from './ui';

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
      <Card style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
        <IconTile icon={Link2} tone="neutral" />
        <View style={{flex: 1}}>
          <T variant="label" style={{fontSize: 15}}>
            Your referral link
          </T>
          <T variant="caption" style={{marginTop: 3, lineHeight: 18}}>
            Your link isn't ready yet. Ask your admin to set up the website for your organization.
          </T>
        </View>
      </Card>
    );
  }

  const leadMsg = leadInviteMessage(leadLink, user?.name);

  return (
    <Card padded={false} style={{overflow: 'hidden'}}>
      <View style={{padding: 18}}>
        <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
          {/* QR — tap karke bada */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show QR code"
            onPress={() => setQrOpen(true)}
            style={({pressed}) => [st.qrThumb, pressed && {opacity: 0.8}]}>
            <QRCode value={leadLink} size={80} color={palette.ink} backgroundColor={palette.field} />
          </Pressable>
          <View style={{flex: 1, minWidth: 0}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <T variant="heading" style={{fontSize: 16, flexShrink: 1}} numberOfLines={1}>
                Your lead link
              </T>
              {me?.code ? (
                <View style={st.code}>
                  <Text style={st.codeText}>{me.code}</Text>
                </View>
              ) : null}
            </View>
            <T variant="caption" style={{marginTop: 4, lineHeight: 18, fontFamily: fonts.medium}}>
              Whoever fills this form lands in your leads.
            </T>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share lead link"
              onPress={() => shareText(leadLink)}
              style={({pressed}) => [st.linkBox, pressed && {opacity: 0.8}]}>
              <Text style={st.linkText} numberOfLines={1}>
                {leadLink.replace(/^https?:\/\//, '')}
              </Text>
              <Share2 size={15} color={palette.primaryText} />
            </Pressable>
          </View>
        </View>

        <View style={{flexDirection: 'row', gap: 8, marginTop: 16}}>
          <Button
            label="Share link"
            icon={Share2}
            variant="ink"
            onPress={() => shareText(leadMsg)}
            style={{flex: 1}}
            size="md"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => shareOnWhatsApp(leadMsg)}
            style={({pressed}) => [st.whatsapp, pressed && {opacity: 0.85}]}>
            <MessageCircle size={18} color={tones.green.fg} strokeWidth={2.2} />
            <Text style={st.whatsappText}>WhatsApp</Text>
          </Pressable>
        </View>
      </View>

      {!compact && siteLink ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => shareText(siteInviteMessage(siteLink))}
          style={({pressed}) => [st.site, pressed && {opacity: 0.8}]}>
          <IconTile icon={Globe} tone="info" size={36} />
          <View style={{flex: 1}}>
            <T variant="label" style={{fontSize: 14}}>
              Share website link
            </T>
            <T variant="caption" numberOfLines={1} style={{marginTop: 1, fontFamily: fonts.medium}}>
              Sign-ups and purchases through it count as yours
            </T>
          </View>
          <Share2 size={16} color={palette.primaryText} />
        </Pressable>
      ) : null}

      <Modal
        isVisible={qrOpen}
        onBackdropPress={() => setQrOpen(false)}
        onBackButtonPress={() => setQrOpen(false)}
        style={{margin: 0, justifyContent: 'flex-end'}}>
        <View style={st.sheet}>
          <View style={st.grabber} />
          <View style={st.sheetHead}>
            <View style={{flex: 1}}>
              <T variant="title" style={{fontSize: 20}}>
                Scan to fill the form
              </T>
              <T variant="caption" style={{marginTop: 4, fontFamily: fonts.medium, fontSize: 13}}>
                Whoever scans and fills it lands in your leads.
              </T>
            </View>
            <IconButton icon={X} label="Close" onPress={() => setQrOpen(false)} size={44} />
          </View>
          <View style={st.qrWrap}>
            <QRCode value={leadLink} size={220} color={palette.ink} backgroundColor="#FFFFFF" quietZone={12} />
          </View>
          {me?.code ? <Text style={st.qrCode}>Code: {me.code}</Text> : null}
          <Button
            label="Share link"
            variant="ink"
            icon={Share2}
            onPress={() => shareText(leadMsg)}
            style={{marginTop: 20}}
          />
        </View>
      </Modal>
    </Card>
  );
};

const st = StyleSheet.create({
  qrThumb: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: palette.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: {
    backgroundColor: palette.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  codeText: {fontFamily: fonts.extrabold, fontSize: 11, color: palette.primaryText, letterSpacing: 0.5},
  linkBox: {
    marginTop: 10,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: palette.border,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkText: {flex: 1, fontFamily: fonts.bold, fontSize: 12, color: palette.text},
  whatsapp: {
    flex: 1,
    height: 44,
    borderRadius: 16,
    backgroundColor: tones.green.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whatsappText: {fontFamily: fonts.extrabold, fontSize: 15, color: tones.green.fg},
  site: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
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
  sheetHead: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
  qrWrap: {
    alignSelf: 'center',
    marginTop: 22,
    padding: 10,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: palette.line,
  },
  qrCode: {
    textAlign: 'center',
    marginTop: 14,
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: palette.primaryText,
    letterSpacing: 0.5,
  },
});

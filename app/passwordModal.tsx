import React from 'react';
import {KeyboardAvoidingView, Modal, Platform, ScrollView, View} from 'react-native';
import {KeyRound} from 'lucide-react-native';
import {IconTile, T} from '~/components/ds';
import {palette, radius, shadows} from '~/lib/theme';
import PasswordDetails from './passwordDetails';

const PasswordModal = ({visible, onClose}: any) => {
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView
        style={{flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)'}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{flexGrow: 1, justifyContent: 'center', padding: 16}}>
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: radius.xl,
              padding: 22,
              gap: 18,
              ...shadows.floating,
            }}>
            <View style={{alignItems: 'center', gap: 12}}>
              <IconTile icon={KeyRound} tone="warn" size={56} />
              <T variant="heading" style={{textAlign: 'center', fontSize: 18, lineHeight: 24}}>
                To continue using the app, please change your default password!
              </T>
            </View>
            <View style={{height: 1, backgroundColor: palette.line}} />
            <PasswordDetails modal={true} onClose={onClose} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};
export default PasswordModal;

import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {Image} from 'expo-image';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {X} from 'lucide-react-native';
import {Press} from '~/components/ds';
import {Confetti} from '~/components/training/Confetti';
import {GradientFill} from '~/components/training/GradientFill';
import {fonts} from '~/lib/theme';

/** "Well done, session 3 is complete." with confetti, as on the web (`LessonCompleteModal`) */
export const CompletePopup = ({
  visible,
  label,
  title,
  thumbnail,
  nextLabel,
  hasNext,
  onContinue,
  onAll,
  onClose,
}: {
  visible: boolean;
  /** "Session 3" / "Intro 2" */
  label?: string;
  title?: string;
  thumbnail?: string;
  hasNext: boolean;
  nextLabel?: string;
  onContinue: () => void;
  onAll: () => void;
  onClose: () => void;
}) => {
  const insets = useSafeAreaInsets();
  return (
  <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'flex-end', backgroundColor: 'rgba(10,10,11,0.6)'}}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View
        accessibilityViewIsModal
        style={{width: '100%', maxWidth: 520, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff'}}>
        <View style={{width: '100%', aspectRatio: 16 / 9, backgroundColor: '#18181B'}}>
          {thumbnail ? (
            <Image source={{uri: thumbnail}} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFill, {alignItems: 'center', justifyContent: 'center', padding: 24}]}>
              <GradientFill from="#37156F" to="#0A0A0B" />
              <Text style={{fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 24, color: '#fff', textAlign: 'center'}}>
                {title || ''}
              </Text>
            </View>
          )}
          <Press
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            hitSlop={8}
            style={({pressed}) => ({
              position: 'absolute',
              top: 12,
              right: 12,
              width: 34,
              height: 34,
              borderRadius: 17,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.35)',
            })}>
            <X size={16} color="#fff" strokeWidth={2} />
          </Press>
        </View>
        <View style={{alignItems: 'center', paddingTop: 22, paddingBottom: 22 + insets.bottom, paddingHorizontal: 20}}>
          <Text
            style={{
              fontFamily: fonts.extrabold,
              fontSize: 21,
              lineHeight: 25,
              letterSpacing: -0.42,
              color: '#0F0F10',
              textAlign: 'center',
            }}>
            Well done, {label ? label.toLowerCase() : 'this session'} is complete.
          </Text>
          <Press
            accessibilityRole="button"
            onPress={hasNext ? onContinue : onAll}
            style={({pressed}) => ({
              alignSelf: 'stretch',
              height: 44,
              marginTop: 22,
              paddingHorizontal: 20,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? '#000' : '#0F0F10',
            })}>
            <Text numberOfLines={1} style={{fontFamily: fonts.semibold, fontSize: 15, color: '#fff'}}>
              {hasNext ? `Continue to ${(nextLabel || 'the next session').toLowerCase()}` : "You've finished this training"}
            </Text>
          </Press>
          <Press accessibilityRole="button" onPress={onAll} hitSlop={8} style={{marginTop: 14}}>
            <Text style={{fontFamily: fonts.semibold, fontSize: 15, color: '#0F0F10'}}>Back to All Sessions</Text>
          </Press>
        </View>
      </View>
      {visible ? <Confetti /> : null}
    </View>
  </Modal>
  );
};

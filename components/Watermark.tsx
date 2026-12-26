import React from 'react';
import {Dimensions, StyleSheet, Text, View} from 'react-native';
import {useSessionContext} from '~/providers/session/ctx';

const {width: W} = Dimensions.get('window');

/**
 * Staff name + mobile over the whole viewer, so a leaked screenshot shows whose
 * it was. Plain RN View/Text (no className defaults), drawn above the native
 * PDF view: zIndex for iOS, elevation for Android.
 */
export const Watermark = ({text}: {text: string}) =>
  text ? (
    <View pointerEvents="none" style={styles.markLayer}>
      {Array.from({length: 7}).map((_, i) => (
        <Text key={i} numberOfLines={1} style={[styles.markText, {marginLeft: i % 2 ? 60 : -60}]}>
          {text}
        </Text>
      ))}
    </View>
  ) : null;

const styles = StyleSheet.create({
  markLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    elevation: 50,
    justifyContent: 'space-around',
    alignItems: 'center',
    overflow: 'hidden',
  },
  markText: {
    width: W * 1.4,
    transform: [{rotate: '-28deg'}],
    textAlign: 'center',
    color: 'rgba(110,110,110,0.32)',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
});

/** Logged-in staff's name + mobile (email if no mobile). */
export const useStaffMark = () => {
  const {user} = useSessionContext();
  return [user?.name, user?.contact || user?.email].filter(Boolean).join(' · ');
};

/** On-screen mark for images. PDFs carry it on the page itself — see StaffPdf. */
export const StaffWatermark = () => <Watermark text={useStaffMark()} />;

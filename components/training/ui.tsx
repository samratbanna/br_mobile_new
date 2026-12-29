import React from 'react';
import {View} from 'react-native';
import {Image} from 'expo-image';
import {GraduationCap, LucideIcon, PlayCircle} from 'lucide-react-native';
import {avatarTone, palette, tones} from '~/lib/theme';

/**
 * Small pieces of the Learn tab in the app's own design. The training and
 * session pages look like the web: see `theme.ts` and `rows.tsx` here.
 */

/** "6 mins", "45 secs": the same words as the web's session list */
export const minsLabel = (sec?: number) => {
  const s = Math.round(Number(sec || 0));
  if (s <= 0) return '';
  if (s < 60) return `${s} ${s === 1 ? 'sec' : 'secs'}`;
  const m = Math.round(s / 60);
  return `${m} ${m === 1 ? 'min' : 'mins'}`;
};

/**
 * Chhota square tile (course card / continue card) — thumbnail ho to wo,
 * warna title se nikla halka rang + icon.
 */
export const CourseTile = ({
  uri,
  title,
  size = 76,
  icon: Icon = GraduationCap,
  play,
}: {
  uri?: string;
  title?: string;
  size?: number;
  icon?: LucideIcon;
  /** beech me gol play button */
  play?: boolean;
}) => {
  const tone = avatarTone(title);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        overflow: 'hidden',
        backgroundColor: tone.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {uri ? (
        <Image source={{uri}} style={{position: 'absolute', width: size, height: size}} contentFit="cover" />
      ) : (
        <>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -size * 0.2,
              bottom: -size * 0.2,
              width: size * 0.65,
              height: size * 0.65,
              borderRadius: size * 0.33,
              backgroundColor: tone.solid,
              opacity: 0.22,
            }}
          />
          {play ? null : <Icon size={size * 0.38} color={tone.fg} strokeWidth={1.9} />}
        </>
      )}
      {play ? (
        <View
          style={{
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size * 0.23,
            backgroundColor: palette.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <PlayCircle size={size * 0.26} color="#fff" strokeWidth={2} />
        </View>
      ) : null}
    </View>
  );
};

/** 6px gol progress bar (flex-1, row me lagta hai) */
export const ProgressBar = ({percent, done, color}: {percent: number; done?: boolean; color?: string}) => (
  <View style={{flex: 1, height: 6, borderRadius: 6, backgroundColor: palette.line, overflow: 'hidden'}}>
    <View
      style={{
        width: `${Math.max(0, Math.min(100, percent || 0))}%`,
        height: 6,
        borderRadius: 6,
        backgroundColor: color || (done ? tones.success.solid : palette.primary),
      }}
    />
  </View>
);

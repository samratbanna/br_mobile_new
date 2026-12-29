import React from 'react';
import {StyleSheet} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';

/** Fills its parent with a gradient from the top left to the bottom right */
export const GradientFill = ({from, to}: {from: string; to: string}) => (
  <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id="fill" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={from} />
        <Stop offset="1" stopColor={to} />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="100%" fill="url(#fill)" />
  </Svg>
);

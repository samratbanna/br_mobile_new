import React, {useEffect, useMemo, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions} from 'react-native';
import confetti from '~/assets/confetti.json';

/** One piece: start frame, x at start / middle / end, y the same, turn from / to, 5 × height scale, width, height, colour */
type Piece = number[];

/**
 * The confetti of the web's complete popup, once, from top to bottom in 4
 * seconds. `assets/confetti.json` has the same pieces, colours and paths as the
 * web's Lottie file, so the app needs no Lottie package.
 */
export const Confetti = () => {
  const {width, height} = useWindowDimensions();
  const [time] = useState(() => new Animated.Value(0));
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let running: Animated.CompositeAnimation | null = null;
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduced => {
        if (reduced || gone) return;
        setShown(true);
        running = Animated.timing(time, {
          toValue: confetti.frames,
          duration: (confetti.frames / confetti.fps) * 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        });
        running.start(({finished}) => finished && !gone && setShown(false));
      });
    return () => {
      gone = true;
      running?.stop();
    };
  }, [time]);

  const pieces = useMemo(() => {
    // fills the screen, like the web's canvas ("cover")
    const scale = Math.max(width / confetti.width, height / confetti.height);
    const left = (width - confetti.width * scale) / 2;
    const top = (height - confetti.height * scale) / 2;
    const end = confetti.frames;
    return (confetti.pieces as Piece[]).flatMap((p, key) => {
      const [start, x0, x1, x2, y0, y1, y2, r0, r1, s0, s1, s2, s3, s4, w, h, color] = p;
      const xs = [x0, x1, x2].map(x => left + x * scale);
      if (xs.every(x => x < -30) || xs.every(x => x > width + 30)) return [];
      const middle = start + (end - start) / 2;
      const at = (a: number[], b: number[]) =>
        time.interpolate({inputRange: a, outputRange: b, extrapolate: 'clamp'});
      const quarter = (end - start) / 4;
      return [
        <Animated.View
          key={key}
          style={{
            position: 'absolute',
            left: (-w * scale) / 2,
            top: (-h * scale) / 2,
            width: w * scale,
            height: h * scale,
            backgroundColor: confetti.colors[color],
            opacity: at([start, start + 0.01, end - 9, end], [0, 0.94, 0.94, 0]),
            transform: [
              {translateX: at([start, middle, end], xs)},
              {translateY: at([start, middle, end], [y0, y1, y2].map(y => top + y * scale))},
              {
                rotate: time.interpolate({
                  inputRange: [start, end],
                  outputRange: [`${r0}deg`, `${r1}deg`],
                  extrapolate: 'clamp',
                }),
              },
              {
                scaleY: at(
                  [start, start + quarter, start + quarter * 2, start + quarter * 3, end],
                  [s0, s1, s2, s3, s4],
                ),
              },
            ],
          }}
        />,
      ];
    });
  }, [height, time, width]);

  if (!shown) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, {overflow: 'hidden'}]}>
      {pieces}
    </View>
  );
};

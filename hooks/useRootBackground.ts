import {useCallback} from 'react';
import {useFocusEffect} from 'expo-router';
import * as SystemUI from 'expo-system-ui';

const NORMAL = '#ffffff';

/** Colours of the open screens, the last one is used. Screens change in any order. */
let wanted: {color: string}[] = [];

const apply = () => {
  SystemUI.setBackgroundColorAsync(wanted[wanted.length - 1]?.color || NORMAL).catch(() => {});
};

/**
 * Colour behind the screen: the strip next to the phone's own bar at the
 * bottom. It would stay white under a black page.
 */
export const useRootBackground = (color: string) => {
  useFocusEffect(
    useCallback(() => {
      const mine = {color};
      wanted.push(mine);
      apply();
      return () => {
        wanted = wanted.filter(w => w !== mine);
        apply();
      };
    }, [color]),
  );
};

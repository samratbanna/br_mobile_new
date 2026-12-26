/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { NAV_THEME } from '~/lib/constants';


export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof NAV_THEME.light & keyof typeof NAV_THEME.dark
) {
  // App sirf light theme ke liye bani hai: phone dark mode me bhi light.
  const theme = 'light' as const;
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return NAV_THEME[theme][colorName];
  }
}

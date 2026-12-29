import {TextStyle} from 'react-native';

/**
 * Look of the training pages. All values come from the web (admin panel):
 * the course page (`CourseDetailView.tsx`, `course/rows.tsx`) and the session
 * page (`lesson-ui.css`), in their phone sizes. Change them there first.
 */

/** Google Sans Flex, one file per width / weight (registered in app/_layout.tsx) */
export const flex = {
  regular: 'GoogleSansFlex',
  medium: 'GoogleSansFlexMedium',
  semibold: 'GoogleSansFlexSemiBold',
  /** width 92: descriptions and small text */
  text: 'GoogleSansFlexText',
  /** width 75: the big title of a training */
  condensed: 'GoogleSansFlexCondensed',
};

/** Same font inside HTML blocks (WebView) */
export const FLEX_FONT_URL =
  'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wdth,wght@75..125,100..900&display=swap';

/** The web panel uses this colour for staff in every organization */
export const BRAND = '#7B2FF7';

export const DARK = {
  bg: '#000000',
  text: '#F9F9F9',
  muted: '#979CA5',
  light: '#F3F4F6',
  pillBorder: '#CED1D7',
  hover: '#0F131A',
  accent: '#D299FE',
  check: '#18C176',
  meta: 'rgba(255, 255, 255, 0.698)',
};

export type RowTone = {
  strong: string;
  muted: string;
  heading: string;
  icon: string;
  divider: string;
  pressed: string;
  thumbBg: string;
  placeholder: string;
};

export const ROW_TONES: Record<'dark' | 'light', RowTone> = {
  dark: {
    strong: '#FFFFFF',
    muted: '#979CA5',
    heading: '#DFE1E5',
    icon: '#F3F4F6',
    divider: '#292D38',
    pressed: '#0F131A',
    thumbBg: '#181D26',
    placeholder: 'rgba(255, 255, 255, 0.36)',
  },
  light: {
    strong: '#0F131A',
    muted: '#71767F',
    heading: '#0F131A',
    icon: '#41464F',
    divider: '#DFE1E5',
    pressed: '#F3F4F6',
    thumbBg: '#F3F4F6',
    placeholder: '#979CA5',
  },
};

const text = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing: number): TextStyle => ({
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing,
});

/** Text styles, named as on the web */
export const TS = {
  body: text(flex.text, 14, 20, 0.4),
  caption: text(flex.text, 12, 16, 0.4),
  title7: text(flex.medium, 16, 20, 0.2),
  title8: text(flex.medium, 14, 18, 0.2),
  title9: text(flex.medium, 12, 16, 0.2),
};

/** "1 hour 2 mins" */
export const durationWords = (sec?: number) => {
  const s = Number(sec || 0);
  if (s <= 0) return '';
  const mins = Math.max(1, Math.round(s / 60));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : '', m ? `${m} ${m === 1 ? 'min' : 'mins'}` : '']
    .filter(Boolean)
    .join(' ');
};

/** List rows: "59 secs", "9 mins", "1 hour 2 mins" */
export const rowDuration = (sec?: number) => {
  const s = Math.round(Number(sec || 0));
  if (s <= 0) return '';
  if (s < 60) return `${s} ${s === 1 ? 'sec' : 'secs'}`;
  return durationWords(s);
};

/** "14 hr 10 min": Stats on the training page */
export const statDuration = (sec?: number) => {
  const mins = Math.round(Number(sec || 0) / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
};

/** "3:20" / "1:02:05" */
export const clockTime = (sec?: number) => {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
};

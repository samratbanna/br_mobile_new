import React from 'react';
import Svg, {Path} from 'react-native-svg';

/**
 * The icons of the web training pages, same shapes (`LessonIcons.jsx`, Chakra
 * icons and Material icons there).
 */
type IconProps = {size?: number; color?: string};
export type TrainingIcon = (props: IconProps) => React.JSX.Element;

const make =
  (d: string, opts: {evenOdd?: boolean; viewBox?: string} = {}): TrainingIcon =>
  ({size = 20, color = '#0F131A'}) => (
    <Svg width={size} height={size} viewBox={opts.viewBox || '0 0 24 24'}>
      <Path d={d} fill={color} fillRule={opts.evenOdd ? 'evenodd' : 'nonzero'} clipRule={opts.evenOdd ? 'evenodd' : 'nonzero'} />
    </Svg>
  );

// session page
export const ArrowLeft = make(
  'M12.884 4.116a1.25 1.25 0 0 0-1.768 0l-7 7a1.25 1.25 0 0 0 0 1.768l7 7a1.25 1.25 0 0 0 1.768-1.768L8.018 13.25H19a1.25 1.25 0 1 0 0-2.5H8.018l4.866-4.866a1.25 1.25 0 0 0 0-1.768',
);
export const ArrowRight = make(
  'M12.884 4.116a1.25 1.25 0 0 0-1.768 1.768l4.866 4.866H5a1.25 1.25 0 1 0 0 2.5h10.982l-4.866 4.866a1.25 1.25 0 0 0 1.768 1.768l7-7a1.25 1.25 0 0 0 0-1.768z',
);
export const BookOpen = make(
  'M22 2h-6c-1.3 0-2.6.5-3.5 1.5-.2.1-.4.3-.5.5-.1-.2-.3-.4-.5-.6C10.6 2.5 9.3 2 8 2H2c-.6 0-1 .4-1 1v15c0 .6.4 1 1 1h7c.5 0 1 .2 1.4.6s.6.9.6 1.4c0 .6.4 1 1 1s1-.4 1-1c0-.5.2-1 .6-1.4s.9-.6 1.4-.6h7c.6 0 1-.4 1-1V3c0-.6-.4-1-1-1M11 17.5c-.6-.3-1.3-.5-2-.5H3V4h5c.8 0 1.6.3 2.1.9S11 6.2 11 7zm10-.5h-6c-.7 0-1.4.2-2 .5V7c0-.8.3-1.6.9-2.1.5-.6 1.3-.9 2.1-.9h5z',
  {evenOdd: true},
);
export const FileOutlined = make(
  'M5 3a1 1 0 0 1 1-1h8.586a1 1 0 0 1 .707.293l4.414 4.414A1 1 0 0 1 20 7.414V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zm2 1v16h11V8h-3.5A1.5 1.5 0 0 1 13 6.5V4zm8 .414V6.5a.5.5 0 0 0 .5.5h2.086zM9 12a1 1 0 0 1 1-1h5a1 1 0 1 1 0 2h-5a1 1 0 0 1-1-1m0 4a1 1 0 0 1 1-1h5a1 1 0 1 1 0 2h-5a1 1 0 0 1-1-1',
  {evenOdd: true},
);
export const Close = make(
  'M18.884 5.116a1.25 1.25 0 0 0-1.768 0L12 10.232 6.884 5.116a1.25 1.25 0 1 0-1.768 1.768L10.232 12l-5.116 5.116a1.25 1.25 0 0 0 1.768 1.768L12 13.768l5.116 5.116a1.25 1.25 0 0 0 1.768-1.768L13.768 12l5.116-5.116a1.25 1.25 0 0 0 0-1.768',
);
export const ChevronRight = make(
  'M9.884 5.116a1.25 1.25 0 1 0-1.768 1.768L13.232 12l-5.116 5.116a1.25 1.25 0 0 0 1.768 1.768l6-6a1.25 1.25 0 0 0 0-1.768z',
);
export const CheckCircle = make(
  'M12 1C5.925 1 1 5.925 1 12s4.925 11 11 11 11-4.925 11-11S18.075 1 12 1m5.31 8.457a1 1 0 0 0-1.413-1.414l-5.5 5.793-2.293-2.293a1 1 0 1 0-1.415 1.414l3 3a1 1 0 0 0 1.415 0z',
  {evenOdd: true},
);
export const Check = make(
  'M20.707 5.793a1 1 0 0 1 0 1.414l-11 11a1 1 0 0 1-1.414 0l-5-5a1 1 0 1 1 1.414-1.414L9 16.086 19.293 5.793a1 1 0 0 1 1.414 0',
  {evenOdd: true},
);

// training page and list rows
export const ArrowBackIcon = make('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z');
export const ChevronRightIcon = make('M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z');
export const ChevronDownIcon = make('M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z');
export const ChevronUpIcon = make('M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z');
export const DownloadIcon = make(
  'M11.2857,6.05714 L10.08571,4.85714 L7.85714,7.14786 L7.85714,1 L6.14286,1 L6.14286,7.14786 L3.91429,4.85714 L2.71429,6.05714 L7,10.42857 L11.2857,6.05714 Z M1,11.2857 L1,13 L13,13 L13,11.2857 L1,11.2857 Z',
  {viewBox: '0 0 14 14'},
);
export const MdArticle = make(
  'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z',
);
export const MdHeadphones = make(
  'M12 3a9 9 0 00-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 00-9-9z',
);
export const MdOndemandVideo = make(
  'M21 3H3c-1.11 0-2 .89-2 2v12a2 2 0 002 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5a2 2 0 00-2-2zm0 14H3V5h18v12zm-5-6l-7 4V7z',
);
export const MdPictureAsPdf = make(
  'M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z',
);
export const MdImage = make(
  'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
);
export const MdInsertDriveFile = make(
  'M6 2c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6H6zm7 7V3.5L18.5 9H13z',
);
export const MdSchool = make(
  'M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z',
);
export const MdGridOn = make(
  'M20 2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM8 20H4v-4h4v4zm0-6H4v-4h4v4zm0-6H4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4z',
);
export const MdLink = make(
  'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
);
export const MdFolderZip = make(
  'M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-2 6h-2v2h2v2h-2v2h-2v-2h2v-2h-2v-2h2v-2h-2V8h2v2h2v2z',
);
export const MdOutlinePlayCircle = make(
  'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-2.5-3.5l7-4.5-7-4.5v9z',
);
export const MdAccessTime = make(
  'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zM12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z',
);
export const MdCheckCircle = make(
  'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
);
export const MdPlayArrow = make(
  'M8 5v14l11-7z',
);

export const lessonIcon = (type?: string) =>
  type === 'TEXT' ? MdArticle : type === 'AUDIO' ? MdHeadphones : MdOndemandVideo;

const RESOURCE_ICONS: Record<string, TrainingIcon> = {
  PDF: MdPictureAsPdf,
  IMAGE: MdImage,
  AUDIO: MdHeadphones,
  VIDEO: MdOndemandVideo,
  COURSE: MdSchool,
  EXCEL: MdGridOn,
  LINK: MdLink,
  ZIP: MdFolderZip,
};
export const resourceIcon = (type?: string) => RESOURCE_ICONS[type || ''] || MdInsertDriveFile;

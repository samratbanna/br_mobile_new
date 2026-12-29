import type {WatchData} from '~/lib/watchTracker';

/**
 * Shared by the two players: `WebPlayer` (the web's own player, normally used)
 * and `FallbackPlayer` (when that page can't open).
 *
 * The messages are the ones of the web page `/app-player`
 * (admin: `components/appPlayer/bridge.js`). Change both together.
 */

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'blocked';

export type PlayerEvent =
  /** What was watched since the last message */
  | {type: 'watch'; watch: WatchData}
  /** How much of the session was watched in all visits together */
  | {type: 'coverage'; pct: number}
  | {type: 'status'; status: PlayerStatus}
  /** Continues where the person stopped */
  | {type: 'resumed'; at: number}
  /** The full screen button was pressed */
  | {type: 'fullscreen'; on: boolean}
  | {type: 'error'; reason: 'MEDIA' | 'NOTHING_TO_PLAY'}
  /** Height of the audio card */
  | {type: 'size'; height: number};

export type PlayerAudio = {
  url: string;
  title?: string;
  description?: string;
  cover?: string;
  bookmarked?: boolean;
  tracks?: {id: string; name?: string; image?: string; url: string}[];
};

export type PlayerItem = {
  tag: string;
  kind: 'video' | 'audio';
  youtubeId?: string;
  src?: string;
  audio?: PlayerAudio;
  title?: string;
  subtitle?: string;
  poster?: string;
  /** false = it plays, but it is not measured */
  track: boolean;
};

/** Where to start, asked each time the player loads */
export type PlayerStart = {startAt: number; watched: {buckets: number[]; durationSec: number}};

export type PlayerHandle = {
  /** Send what was watched up to now */
  flush: () => void;
  pause: () => void;
};

/** Where to continue: not in the first seconds, and not when only the end is left */
export const resumePoint = (at: number, duration?: number) => (at > 5 && at < (Number(duration) || 0) - 10 ? at : 0);

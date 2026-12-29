/**
 * What was really watched, from the player's time ticks. Same rules as the web
 * (admin `useWatchTracker.js`) and the server (`training-watch.ts`):
 * - normal playing → watched seconds + the 5-second parts
 * - jumped forward → skip (how often, how many seconds)
 * - went back → rewind
 *
 * Faster speed is not a skip: between two ticks the player can move
 * `real time × speed`. More than that is a skip.
 *
 * Only used when the shared web player can't open. That player measures by
 * itself and sends the result.
 */

/** Size of one part (the server uses the same) */
export const WATCH_BUCKET_SEC = 5;

/** This much watched = the session is complete (the server decides with the same number) */
export const FULL_WATCH_PCT = 90;

/** Moving this far between two ticks is always normal */
const SKIP_MIN_SEC = 2;
/** Moving back this far = rewind */
const REWIND_MIN_SEC = 1;
/** A longer gap between two ticks means the player was stopped */
const MAX_TICK_GAP_SEC = 10;
/**
 * Audio keeps playing with the screen locked, where ticks can stop for minutes.
 * If the player was not paused, that time was heard, it is not a skip.
 */
export const AUDIO_TICK_GAP_SEC = 900;
/** Room for late ticks */
const REACH_FACTOR = 1.25;
const REACH_SLACK_SEC = 1;

export type WatchData = {
  watchedSec: number;
  buckets: number[];
  skips: number;
  skippedSec: number;
  rewinds: number;
  positionSec?: number;
  durationSec?: number;
};

type Pending = {watched: number; buckets: Set<number>; skips: number; skippedSec: number; rewinds: number};

const empty = (): Pending => ({watched: 0, buckets: new Set(), skips: 0, skippedSec: 0, rewinds: 0});

const cleanBuckets = (buckets?: unknown) =>
  (Array.isArray(buckets) ? buckets : []).filter((n): n is number => Number.isInteger(n) && n >= 0);

export class WatchTracker {
  position = 0;
  duration = 0;

  private pending = empty();
  private last: number | null = null;
  private lastWall: number | null = null;
  private lastRate = 1;
  private lastPaused = true;
  /** Parts watched now, and parts from earlier visits (only for the %) */
  private session = new Set<number>();
  private before = new Set<number>();

  constructor(private readonly now: () => number = () => Date.now() / 1000) {}

  private mark(from: number, to: number) {
    const a = Math.max(0, Math.floor(from / WATCH_BUCKET_SEC));
    const b = Math.max(a, Math.floor(to / WATCH_BUCKET_SEC));
    for (let i = a; i <= b && i - a < 400; i++) {
      this.pending.buckets.add(i);
      this.session.add(i);
    }
  }

  /**
   * `t` = current second. When paused, a moved position is a seek, not watching.
   * `maxGap` = longest real time between two ticks to trust (audio).
   */
  tick(t: number, duration?: number, opts: {rate?: number; paused?: boolean; maxGap?: number} = {}) {
    const at = Number(t);
    if (!Number.isFinite(at) || at < 0) return;
    if (Number(duration) > 0 && Number.isFinite(Number(duration))) this.duration = Number(duration);
    const rate = Number(opts.rate) > 0 && Number.isFinite(Number(opts.rate)) ? Number(opts.rate) : 1;
    const paused = !!opts.paused;
    const wall = this.now();
    if (this.last !== null) {
      const delta = at - this.last;
      const gap =
        this.lastWall !== null && !paused && !this.lastPaused
          ? Math.min(Math.max(0, wall - this.lastWall), opts.maxGap || MAX_TICK_GAP_SEC)
          : 0;
      const reach = Math.max(SKIP_MIN_SEC, gap * Math.max(rate, this.lastRate) * REACH_FACTOR + REACH_SLACK_SEC);
      if (delta > 0 && delta < reach) {
        this.pending.watched += delta;
        this.mark(this.last, at);
      } else if (delta >= reach) {
        this.pending.skips += 1;
        this.pending.skippedSec += delta;
      } else if (delta <= -REWIND_MIN_SEC) {
        this.pending.rewinds += 1;
      }
    }
    this.last = at;
    this.lastWall = wall;
    this.lastRate = rate;
    this.lastPaused = paused;
    this.position = at;
  }

  /** The player itself moved the position (resume): not a skip */
  rebase(t = 0) {
    this.last = Number(t) || 0;
    this.lastWall = null;
    this.position = this.last;
  }

  /** Parts watched earlier (from the server) */
  seed(buckets?: unknown, duration?: number) {
    this.before = new Set(cleanBuckets(buckets));
    if (!this.duration && Number(duration) > 0) this.duration = Number(duration);
  }

  /** What was watched since the last `take`. Null = nothing. */
  take(): WatchData | null {
    const p = this.pending;
    const watchedSec = Math.round(p.watched);
    if (!watchedSec && !p.buckets.size && !p.skips && !p.rewinds) return null;
    this.pending = empty();
    return {
      watchedSec,
      buckets: [...p.buckets],
      skips: p.skips,
      skippedSec: Math.round(p.skippedSec),
      rewinds: p.rewinds,
      positionSec: Math.round(this.position),
      ...(this.duration ? {durationSec: Math.round(this.duration)} : {}),
    };
  }

  /** How much of the session was watched, in all visits together */
  coverage(): number {
    const total = this.duration ? Math.ceil(this.duration / WATCH_BUCKET_SEC) : 0;
    if (!total) return 0;
    let seen = this.session.size;
    this.before.forEach(i => {
      if (i < total && !this.session.has(i)) seen += 1;
    });
    return Math.min(100, Math.round((seen / total) * 100));
  }
}

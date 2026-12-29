import AsyncStorage from '@react-native-async-storage/async-storage';
import {newId} from '~/lib/newId';
import {postTrainingProgress} from '~/services/training.service';
import type {WatchData} from '~/lib/watchTracker';

/**
 * Everything watched goes into this list first and stays on the phone until
 * the server has it. So nothing is lost without internet, or when the app is
 * closed in the middle.
 *
 * Each entry has its own `saveId` (sent twice = counted once) and the time it
 * was watched (`agoSec` for the server). Entries are sent oldest first, and
 * only for the staff member who is logged in.
 */

const STORE_KEY = 'training-watch-queue-v1';

/** Older than this is thrown away (the server accepts 30 days) */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
/** One entry stays inside what the server accepts in one save */
const MAX_MERGE_SEC = 600;
const MAX_MERGE_BUCKETS = 200;
/** Two entries meet inside one part. More in common = watched again, which counts on its own. */
const MAX_COMMON_BUCKETS = 1;
/** Not the entry's fault: login expired, busy, too many requests. Tried again later. */
const RETRY_STATUS = [401, 408, 409, 425, 429];

export type WatchEntry = WatchData & {
  saveId: string;
  staffId: string;
  lessonId: string;
  visitId?: string;
  /** AUDIO = the audio under a video, kept apart from the video */
  media?: 'AUDIO';
  /** When it was watched (phone clock) */
  endedAt: number;
  isCompleted?: boolean;
  opened?: boolean;
  /** Sent at least once. The server may have it already, so nothing may be added. */
  tried?: boolean;
};

export type WatchInput = Partial<WatchData> & {
  lessonId: string;
  visitId?: string | null;
  media?: 'AUDIO';
  isCompleted?: boolean;
  opened?: boolean;
};

/** Adds to the last entry of the same visit and player when that loses nothing, else a new entry */
export const addEntry = (list: WatchEntry[], entry: WatchEntry): WatchEntry[] => {
  const last = list[list.length - 1];
  if (
    last &&
    !last.tried &&
    !last.opened &&
    !entry.opened &&
    last.staffId === entry.staffId &&
    last.lessonId === entry.lessonId &&
    (last.visitId || '') === (entry.visitId || '') &&
    last.media === entry.media
  ) {
    const known = new Set(last.buckets);
    const common = entry.buckets.filter(b => known.has(b)).length;
    const buckets = [...new Set([...last.buckets, ...entry.buckets])];
    const watchedSec = last.watchedSec + entry.watchedSec;
    if (common <= MAX_COMMON_BUCKETS && watchedSec <= MAX_MERGE_SEC && buckets.length <= MAX_MERGE_BUCKETS) {
      const merged: WatchEntry = {
        ...last,
        watchedSec,
        buckets,
        skips: last.skips + entry.skips,
        skippedSec: last.skippedSec + entry.skippedSec,
        rewinds: last.rewinds + entry.rewinds,
        positionSec: entry.positionSec ?? last.positionSec,
        durationSec: entry.durationSec ?? last.durationSec,
        endedAt: entry.endedAt,
        ...(last.isCompleted || entry.isCompleted ? {isCompleted: true} : {}),
      };
      return [...list.slice(0, -1), merged];
    }
  }
  return [...list, entry];
};

/** What the server gets for one entry */
export const toPayload = (e: WatchEntry, now = Date.now()) => ({
  lessonId: e.lessonId,
  saveId: e.saveId,
  device: 'APP' as const,
  agoSec: Math.max(0, Math.round((now - e.endedAt) / 1000)),
  ...(e.visitId ? {visitId: e.visitId} : {}),
  ...(e.media ? {media: e.media} : {}),
  ...(e.opened ? {opened: true} : {}),
  ...(e.isCompleted ? {isCompleted: true} : {}),
  watchedSec: e.watchedSec,
  buckets: e.buckets,
  skips: e.skips,
  skippedSec: e.skippedSec,
  rewinds: e.rewinds,
  ...(e.positionSec !== undefined ? {positionSec: e.positionSec} : {}),
  ...(e.durationSec ? {durationSec: e.durationSec} : {}),
});

// ── the list itself: in memory, written to the phone after every change ──

let staffId: string | null = null;
let entries: WatchEntry[] = [];
let loading: Promise<void> | null = null;
let writing: Promise<unknown> = Promise.resolve();
let sending: Promise<void> | null = null;
let sendAgain = false;

const load = () => {
  if (!loading)
    loading = AsyncStorage.getItem(STORE_KEY)
      .then(raw => {
        const saved = raw ? JSON.parse(raw) : [];
        // something may have been added while this was read
        if (Array.isArray(saved)) entries = [...saved.filter(e => e?.saveId && e?.lessonId && e?.staffId), ...entries];
      })
      .catch(() => {});
  return loading;
};

const persist = () => {
  const text = JSON.stringify(entries);
  writing = writing
    .then(() => (entries.length ? AsyncStorage.setItem(STORE_KEY, text) : AsyncStorage.removeItem(STORE_KEY)))
    .catch(() => {});
  return writing;
};

type SavedListener = (lessonId: string, result: any) => void;
const listeners = new Set<SavedListener>();

/** Called with the server's answer after each entry it accepted */
export const onWatchSaved = (listener: SavedListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const sendAll = async () => {
  await load();
  const oldest = Date.now() - MAX_AGE_MS;
  if (entries.some(e => e.endedAt < oldest)) entries = entries.filter(e => e.endedAt >= oldest);

  for (;;) {
    const owner = staffId;
    const entry = owner ? entries.find(e => e.staffId === owner) : undefined;
    if (!entry) break;
    if (!entry.tried) {
      entries = entries.map(e => (e.saveId === entry.saveId ? {...e, tried: true} : e));
      await persist();
    }
    const res = await postTrainingProgress(toPayload(entry));
    // no internet, or the server is down: the rest stays for later
    if (!res.ok && (!res.status || res.status >= 500 || RETRY_STATUS.includes(res.status))) break;
    // saved, or never acceptable (session removed): either way it is finished
    entries = entries.filter(e => e.saveId !== entry.saveId);
    await persist();
    if (res.ok) listeners.forEach(listener => listener(entry.lessonId, res.data));
  }
  await writing;
};

/** Sends what is waiting. Never throws. */
export const flushWatchQueue = async (): Promise<void> => {
  if (sending) {
    // added while the list was being sent: one more round after it
    sendAgain = true;
    return sending;
  }
  sending = (async () => {
    do {
      sendAgain = false;
      await sendAll().catch(() => {});
    } while (sendAgain);
  })();
  try {
    await sending;
  } finally {
    sending = null;
  }
};

/** Puts what was watched into the list. It is on the phone when the promise ends. */
export const queueWatch = async (input: WatchInput): Promise<void> => {
  if (!staffId) return;
  entries = addEntry(entries, {
    saveId: newId(),
    staffId,
    lessonId: String(input.lessonId),
    ...(input.visitId ? {visitId: input.visitId} : {}),
    ...(input.media ? {media: input.media} : {}),
    watchedSec: Math.max(0, Math.round(input.watchedSec || 0)),
    buckets: input.buckets || [],
    skips: input.skips || 0,
    skippedSec: Math.round(input.skippedSec || 0),
    rewinds: input.rewinds || 0,
    ...(input.positionSec !== undefined ? {positionSec: Math.round(input.positionSec)} : {}),
    ...(input.durationSec ? {durationSec: Math.round(input.durationSec)} : {}),
    ...(input.isCompleted ? {isCompleted: true} : {}),
    ...(input.opened ? {opened: true} : {}),
    endedAt: Date.now(),
  });
  // an older list on the phone must be read before it is written over
  await load();
  await persist();
};

/** Is something of this person still waiting to be sent? */
export const hasWaitingWatch = (lessonId?: string) =>
  entries.some(e => e.staffId === staffId && (!lessonId || e.lessonId === lessonId));

/** Who is logged in. Null = nobody, nothing is sent. */
export const setWatchQueueStaff = (id?: string | null) => {
  staffId = id ? String(id) : null;
};

/** Tests only: like a fresh app start */
export const resetWatchQueue = () => {
  staffId = null;
  entries = [];
  loading = null;
  sending = null;
  sendAgain = false;
  writing = Promise.resolve();
  listeners.clear();
};

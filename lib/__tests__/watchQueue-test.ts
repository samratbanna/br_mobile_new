/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import {postTrainingProgress} from '~/services/training.service';
import {
  WatchInput,
  addEntry,
  flushWatchQueue,
  hasWaitingWatch,
  onWatchSaved,
  queueWatch,
  resetWatchQueue,
  setWatchQueueStaff,
  toPayload,
} from '../watchQueue';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('~/services/training.service', () => ({postTrainingProgress: jest.fn()}));

const post = postTrainingProgress as jest.Mock;
const watch = (from: number, to: number, more: Partial<WatchInput> = {}): WatchInput => ({
  lessonId: 'L1',
  visitId: 'V1',
  watchedSec: (to - from + 1) * 5,
  buckets: Array.from({length: to - from + 1}, (_, i) => from + i),
  skips: 0,
  skippedSec: 0,
  rewinds: 0,
  positionSec: (to + 1) * 5,
  durationSec: 600,
  ...more,
});
const sent = () => post.mock.calls.map(c => c[0]);
const onPhone = async () => JSON.parse((await AsyncStorage.getItem('training-watch-queue-v1')) || '[]');

beforeEach(async () => {
  resetWatchQueue();
  await AsyncStorage.clear();
  post.mockReset().mockResolvedValue({ok: true, status: 201, data: {coveragePct: 10}});
  setWatchQueueStaff('S1');
});
afterEach(() => jest.useRealTimers());

describe('watch queue', () => {
  it('joins the small reports of one visit into one save', async () => {
    await queueWatch(watch(0, 0));
    await queueWatch(watch(1, 1, {skips: 1, skippedSec: 20}));
    await queueWatch(watch(1, 2, {positionSec: 15}));
    await flushWatchQueue();
    expect(sent()).toHaveLength(1);
    expect(sent()[0]).toMatchObject({
      lessonId: 'L1',
      visitId: 'V1',
      device: 'APP',
      buckets: [0, 1, 2],
      watchedSec: 20,
      skips: 1,
      skippedSec: 20,
      positionSec: 15,
    });
    expect(sent()[0].saveId).toBeTruthy();
    expect(await onPhone()).toEqual([]);
  });

  it('keeps a second viewing apart, so it counts again', async () => {
    await queueWatch(watch(0, 9));
    await queueWatch(watch(0, 9));
    await flushWatchQueue();
    expect(sent()).toHaveLength(2);
    expect(sent()[0].saveId).not.toBe(sent()[1].saveId);
  });

  it('keeps visits, sessions and very long parts apart', async () => {
    await queueWatch(watch(0, 1));
    await queueWatch(watch(2, 3, {visitId: 'V2'}));
    await queueWatch(watch(4, 5, {visitId: 'V2', lessonId: 'L2'}));
    await queueWatch(watch(6, 130, {visitId: 'V2', lessonId: 'L2'}));
    await flushWatchQueue();
    expect(sent()).toHaveLength(4);
  });

  it('keeps the audio under a video apart from the video', async () => {
    await queueWatch(watch(0, 1));
    await queueWatch(watch(2, 3, {media: 'AUDIO'}));
    await queueWatch(watch(4, 5, {media: 'AUDIO'}));
    await flushWatchQueue();
    expect(sent().map(p => [p.media, p.buckets])).toEqual([
      [undefined, [0, 1]],
      ['AUDIO', [2, 3, 4, 5]],
    ]);
  });

  it('keeps everything without internet and sends it later with its age', async () => {
    jest.useFakeTimers({now: new Date('2026-12-28T10:00:00Z')});
    post.mockResolvedValue({ok: false});
    await queueWatch(watch(0, 4));
    await flushWatchQueue();
    expect(hasWaitingWatch('L1')).toBe(true);
    expect(await onPhone()).toHaveLength(1);

    jest.setSystemTime(new Date('2026-12-28T12:00:00Z'));
    post.mockResolvedValue({ok: true, status: 201, data: {}});
    await flushWatchQueue();
    expect(sent()[1].agoSec).toBe(7200);
    // the same save again: the server can see it is a repeat
    expect(sent()[1].saveId).toBe(sent()[0].saveId);
    expect(hasWaitingWatch()).toBe(false);
  });

  it('adds nothing to a save the server may already have', async () => {
    post.mockResolvedValueOnce({ok: false});
    await queueWatch(watch(0, 0));
    await flushWatchQueue();
    await queueWatch(watch(1, 1));
    await flushWatchQueue();
    expect(sent().map(p => p.buckets)).toEqual([[0], [0], [1]]);
  });

  it('is still there after the app was closed', async () => {
    post.mockResolvedValue({ok: false});
    await queueWatch(watch(0, 2));
    resetWatchQueue();
    setWatchQueueStaff('S1');
    // new data comes before the old list was read
    await queueWatch(watch(3, 3, {visitId: 'V2'}));
    post.mockResolvedValue({ok: true, status: 201, data: {}});
    post.mockClear();
    await flushWatchQueue();
    expect(sent().map(p => p.visitId)).toEqual(['V1', 'V2']);
  });

  it('waits on server trouble, but drops what can never be saved', async () => {
    post.mockResolvedValueOnce({ok: false, status: 500});
    await queueWatch(watch(0, 0));
    await flushWatchQueue();
    expect(hasWaitingWatch()).toBe(true);
    post.mockResolvedValueOnce({ok: false, status: 401});
    await flushWatchQueue();
    expect(hasWaitingWatch()).toBe(true);
    post.mockResolvedValueOnce({ok: false, status: 404});
    await flushWatchQueue();
    expect(hasWaitingWatch()).toBe(false);
  });

  it('never sends the data of another person on the same phone', async () => {
    post.mockResolvedValue({ok: false});
    await queueWatch(watch(0, 0));
    setWatchQueueStaff('S2');
    post.mockClear();
    post.mockResolvedValue({ok: true, status: 201, data: {}});
    await flushWatchQueue();
    expect(sent()).toHaveLength(0);
    setWatchQueueStaff('S1');
    await flushWatchQueue();
    expect(sent()).toHaveLength(1);
  });

  it('sends what is added during sending, once', async () => {
    let release: (v?: any) => void = () => {};
    post.mockImplementationOnce(() => new Promise<any>(resolve => (release = resolve)));
    await queueWatch(watch(0, 0));
    const first = flushWatchQueue();
    await new Promise<void>(resolve => setImmediate(() => resolve()));
    await queueWatch(watch(1, 1));
    const second = flushWatchQueue();
    release({ok: true, status: 201, data: {}});
    await Promise.all([first, second]);
    expect(sent().map(p => p.buckets)).toEqual([[0], [1]]);
  });

  it('tells the page the answer of the server', async () => {
    const seen: any[] = [];
    onWatchSaved((id, result) => seen.push([id, result.isCompleted]));
    post.mockResolvedValue({ok: true, status: 201, data: {isCompleted: true}});
    await queueWatch({lessonId: 'L1', visitId: 'V1', isCompleted: true});
    await flushWatchQueue();
    expect(sent()[0]).toMatchObject({isCompleted: true, watchedSec: 0});
    expect(seen).toEqual([['L1', true]]);
  });

  it('throws away what is older than 30 days', async () => {
    jest.useFakeTimers({now: new Date('2026-11-01T10:00:00Z')});
    post.mockResolvedValue({ok: false});
    await queueWatch(watch(0, 0));
    jest.setSystemTime(new Date('2026-12-28T10:00:00Z'));
    post.mockClear();
    await flushWatchQueue();
    expect(sent()).toHaveLength(0);
    expect(hasWaitingWatch()).toBe(false);
  });

  it('ignores a phone clock that was set back', () => {
    const [entry] = addEntry([], {
      saveId: 'x',
      staffId: 'S1',
      lessonId: 'L1',
      watchedSec: 5,
      buckets: [0],
      skips: 0,
      skippedSec: 0,
      rewinds: 0,
      endedAt: 5000,
    });
    expect(toPayload(entry, 1000).agoSec).toBe(0);
  });
});

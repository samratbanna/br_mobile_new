/// <reference types="jest" />
import {WatchTracker} from '../watchTracker';

/** Plays from `from` to `to`; the clock runs with it (`rate` = speed) */
const player = () => {
  let clock = 1000;
  const tracker = new WatchTracker(() => clock);
  return {
    tracker,
    wait: (sec: number) => {
      clock += sec;
    },
    play: (from: number, to: number, {rate = 1, step = 1, duration = 100} = {}) => {
      tracker.tick(from, duration, {rate});
      for (let t = from + step * rate; t <= to + 0.001; t += step * rate) {
        clock += step;
        tracker.tick(t, duration, {rate});
      }
    },
  };
};

describe('WatchTracker', () => {
  it('counts normal watching in 5-second parts', () => {
    const {tracker, play} = player();
    tracker.rebase(0);
    play(0, 20);
    expect(tracker.take()).toEqual({
      watchedSec: 20,
      buckets: [0, 1, 2, 3, 4],
      skips: 0,
      skippedSec: 0,
      rewinds: 0,
      positionSec: 20,
      durationSec: 100,
    });
    expect(tracker.coverage()).toBe(25);
    expect(tracker.take()).toBeNull();
  });

  it('does not take 2x speed for a skip', () => {
    const {tracker, play} = player();
    tracker.rebase(0);
    play(0, 100, {rate: 2});
    const watch = tracker.take();
    expect(watch).toMatchObject({watchedSec: 100, skips: 0});
    expect(tracker.coverage()).toBe(100);
  });

  it('counts a jump forward as a skip and does not add the part in between', () => {
    const {tracker, play} = player();
    tracker.rebase(0);
    play(0, 10);
    play(80, 90);
    const watch = tracker.take();
    expect(watch).toMatchObject({watchedSec: 20, skips: 1, skippedSec: 70});
    expect(watch?.buckets).toEqual([0, 1, 2, 16, 17, 18]);
    expect(tracker.coverage()).toBeLessThan(90);
  });

  it('counts going back as a rewind', () => {
    const {tracker, play} = player();
    tracker.rebase(0);
    play(0, 30);
    play(5, 10);
    expect(tracker.take()).toMatchObject({rewinds: 1, skips: 0});
  });

  it('takes a move while paused for a seek, however long the pause was', () => {
    const {tracker, play, wait} = player();
    tracker.rebase(0);
    play(0, 10);
    tracker.tick(10, 100, {paused: true});
    wait(60);
    play(18, 20);
    expect(tracker.take()).toMatchObject({skips: 1, skippedSec: 8, watchedSec: 12});
  });

  it('does not count the resume position as a skip', () => {
    const {tracker, play} = player();
    tracker.rebase(50);
    play(50, 60);
    expect(tracker.take()).toMatchObject({skips: 0, watchedSec: 10});
  });

  it('adds earlier visits to the %, but never sends them again', () => {
    const {tracker, play} = player();
    tracker.seed(Array.from({length: 10}, (_, i) => i), 100);
    expect(tracker.coverage()).toBe(50);
    expect(tracker.take()).toBeNull();
    tracker.rebase(50);
    play(50, 90);
    expect(tracker.coverage()).toBe(95);
    expect(tracker.take()?.buckets[0]).toBe(10);
  });
});

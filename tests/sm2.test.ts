import { describe, expect, it } from 'vitest';
import { intervalLabel, newCardState, nextIntervals, schedule, type CardState } from '../src/state/sm2.ts';
import { startOfDay } from '../src/state/days.ts';

const at9pm = new Date(2026, 11, 5, 21, 0).getTime();

describe('scheduler', () => {
  it('gives a new card Hard 1 d, Good 2 d, Easy 4 d', () => {
    expect(nextIntervals(newCardState())).toEqual({ 2: 1, 3: 2, 4: 4 });
    expect(schedule(undefined, 2, at9pm).interval).toBe(1);
    expect(schedule(undefined, 3, at9pm).interval).toBe(2);
    expect(schedule(undefined, 4, at9pm).interval).toBe(4);
  });

  it('makes a card due from the local start of its due day', () => {
    // Good on a new card at 21:00 waits 2 days and shows at 00:00 two days later, not 21:00
    expect(schedule(undefined, 3, at9pm).due).toBe(new Date(2026, 11, 7).getTime());
    // Again shows the next morning
    expect(schedule(undefined, 1, at9pm).due).toBe(new Date(2026, 11, 6).getTime());
  });

  it('stays on local midnight across a daylight saving change', () => {
    const due = schedule({ reps: 3, interval: 30, ease: 2.5, lapses: 0, due: 0 }, 3, new Date(2026, 2, 1, 21).getTime()).due;
    expect(new Date(due).getHours()).toBe(0);
    expect(due).toBe(startOfDay(new Date(2026, 2, 1).getTime(), 75));
  });

  it('later reviews: Hard x1.2, Good x ease, Easy x ease x1.3, each at least 1 day above the grade below', () => {
    const s: CardState = { reps: 2, interval: 10, ease: 2.5, lapses: 0, due: 0 };
    expect(nextIntervals(s)).toEqual({ 2: 12, 3: 25, 4: 33 });
    // a short interval would round to equal waits; the floor keeps them apart
    const short: CardState = { reps: 1, interval: 1, ease: 1.3, lapses: 0, due: 0 };
    expect(nextIntervals(short)).toEqual({ 2: 2, 3: 3, 4: 4 });
  });

  it('every grade gives a different wait, for any state', () => {
    for (const reps of [0, 1, 4]) for (const interval of [1, 2, 6, 40]) for (const ease of [1.3, 2.5, 3]) {
      const n = nextIntervals({ reps, interval, ease, lapses: 0, due: 0 });
      expect(n[2]).toBeLessThan(n[3]);
      expect(n[3]).toBeLessThan(n[4]);
    }
  });

  it('Again resets reps, keeps ease and counts a lapse; the next pass starts over at the first intervals', () => {
    const s = schedule(schedule(undefined, 3, at9pm), 3, at9pm);
    const lapsed = schedule(s, 1, at9pm);
    expect([lapsed.reps, lapsed.interval, lapsed.lapses, lapsed.ease]).toEqual([0, 1, 1, s.ease]);
    expect(schedule(lapsed, 3, at9pm).interval).toBe(2);
  });

  it('Hard lowers ease, Easy raises it, ease never drops below 1.3', () => {
    expect(schedule(newCardState(), 2, at9pm).ease).toBeLessThan(2.5);
    expect(schedule(newCardState(), 4, at9pm).ease).toBeGreaterThan(2.5);
    let low = newCardState();
    for (let i = 0; i < 20; i++) low = schedule(low, 2, at9pm);
    expect(low.ease).toBe(1.3);
  });

  it('does not mutate its input and rejects bad grades', () => {
    const before = Object.freeze({ ...newCardState() });
    schedule(before, 3, at9pm);
    expect(before).toEqual(newCardState());
    expect(() => schedule(undefined, 5, at9pm)).toThrow(RangeError);
    expect(() => schedule(undefined, 0, at9pm)).toThrow(RangeError);
  });

  it('labels the grade buttons with their own waits', () => {
    expect([1, 2, 3, 4].map((g) => intervalLabel(null, g as 1 | 2 | 3 | 4))).toEqual(['repeats, then 1 d', '1 d', '2 d', '4 d']);
    // the Again label matches what Again does: due from tomorrow's start, the same day a new card's Hard gives
    const at9pm = new Date(2026, 0, 5, 21).getTime();
    expect(schedule(null, 1, at9pm).due).toBe(schedule(null, 2, at9pm).due);
    expect(intervalLabel({ reps: 5, interval: 100, ease: 2.5, lapses: 0, due: 0 }, 3)).toBe('8 mo');
  });
});

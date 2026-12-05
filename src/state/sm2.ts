// shortcut: an SM-2 variant with fixed first intervals and multipliers, no per-user tuning; upgrade to FSRS when the review history passes about 1000 grades
import { startOfDay } from './days.ts';

export const DAY = 86_400_000;

export type Grade = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
export const GRADE_NAMES: Record<Grade, string> = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };

export interface CardState {
  reps: number;
  interval: number; // days
  ease: number;
  lapses: number;
  due: number; // ms timestamp: the local start of the due day
}

// Grades map to SM-2 quality scores, used only for the ease update.
const QUALITY: Record<Grade, number> = { 1: 1, 2: 3, 3: 4, 4: 5 };
/** First intervals in days for a new card or lab, or one that lapsed: Hard, Good, Easy. */
const FIRST: Record<2 | 3 | 4, number> = { 2: 1, 3: 2, 4: 4 };
const HARD_FACTOR = 1.2;
const EASY_BONUS = 1.3;

export const newCardState = (): CardState => ({ reps: 0, interval: 0, ease: 2.5, lapses: 0, due: 0 });

export const isGrade = (g: unknown): g is Grade => g === 1 || g === 2 || g === 3 || g === 4;

/** The waits in days that Hard, Good and Easy would give. They always differ. */
export function nextIntervals(s: CardState): Record<2 | 3 | 4, number> {
  if (s.reps === 0) return { ...FIRST };
  // Again gives 1 day, so each grade waits at least 1 day longer than the grade below it
  const hard = Math.max(2, Math.round(s.interval * HARD_FACTOR));
  const good = Math.max(hard + 1, Math.round(s.interval * s.ease));
  const easy = Math.max(good + 1, Math.round(s.interval * s.ease * EASY_BONUS));
  return { 2: hard, 3: good, 4: easy };
}

/**
 * Pure: returns a new state and never mutates the input. `now` is a ms timestamp.
 * The card is due from the local start of its due day, so a Good at 21:00 shows the next morning.
 */
export function schedule(cardState: CardState | null | undefined, grade: number, now: number): CardState {
  if (!isGrade(grade)) throw new RangeError(`grade must be 1, 2, 3 or 4, got ${grade}`);
  const s = { ...newCardState(), ...cardState };
  if (grade === 1) return { reps: 0, interval: 1, ease: s.ease, lapses: s.lapses + 1, due: startOfDay(now, 1) };
  const interval = nextIntervals(s)[grade];
  const q = QUALITY[grade];
  const ease = Math.max(1.3, Math.round((s.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)) * 100) / 100);
  return { reps: s.reps + 1, interval, ease, lapses: s.lapses, due: startOfDay(now, interval) };
}

function days(n: number): string {
  return n >= 60 ? `${Math.round(n / 30)} mo` : `${n} d`;
}

/** The wait a grade would give, as a short label for the grade buttons. Again repeats the card in this session, then waits 1 day. */
export function intervalLabel(cardState: CardState | null | undefined, grade: Grade): string {
  if (grade === 1) return 'repeats, then 1 d';
  return days(nextIntervals({ ...newCardState(), ...cardState })[grade]);
}

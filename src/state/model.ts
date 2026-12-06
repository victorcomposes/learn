// The one versioned progress document, and the shape check used on load and on import.
import type { CardState } from './sm2.ts';

export const STORAGE_KEY = 'anneal.v1';
/**
 * Stays 1 on purpose: a browser tab still running older code rejects any other version, then overwrites newer progress with its own.
 * `seen` is an optional extra field. A version 2 document, if one exists, is read like version 1.
 */
export const VERSION = 1;

export type ThemePref = 'auto' | 'light' | 'dark';

export interface LessonProgress {
  lastStep: number;
  learned: boolean;
  /**
   * The steps the learner has visited, one bit per step: step n is bit n - 1. Whole numbers up to 2^52, so a lesson holds up to 52 steps.
   * Absent in a stored document that older code wrote, and repaired on read, so it is always set here.
   */
  seen: number;
}

/** The bit of one 1-based step in `seen`. */
export const stepBit = (step: number): number => 2 ** (step - 1);

export interface LabProgress {
  code: string;
  /** At least one run in the current attempt. Show solution needs it. */
  ran: boolean;
  /** All tests passed at least once. */
  passed: boolean;
  /** Set at the first pass. The lab then returns on the review schedule. */
  schedule: CardState | null;
  /** The last code that passed every test. Shown only through Show solution. */
  lastPassing: string | null;
  /** A due lab reopened with the starter code, to rebuild from memory. */
  rebuilding: boolean;
  /** A rebuild passed and waits for a grade. */
  awaitingGrade: boolean;
}

export interface AppState {
  version: typeof VERSION;
  cards: Record<string, CardState>; // key "conceptId/cardId"
  lessons: Record<string, LessonProgress>;
  labs: Record<string, LabProgress>;
  /** Concepts flagged Relearn, each with the card ids that still need Good or Easy. */
  relearn: Record<string, string[]>;
  /** Local days (YYYY-MM-DD) with at least one review, sorted and unique. */
  reviewDays: string[];
  lastLesson: string | null;
  theme: ThemePref;
}

export const emptyState = (): AppState => ({
  version: VERSION, cards: {}, lessons: {}, labs: {}, relearn: {}, reviewDays: [], lastLesson: null, theme: 'auto',
});

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, min: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min;
const int = (v: unknown, min: number): v is number => Number.isInteger(v) && (v as number) >= min;
const MAX_SEEN = 2 ** 52;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isCardState(v: unknown): v is CardState {
  return isObj(v) && int(v.reps, 0) && num(v.interval, 0) && num(v.ease, 1.3) && int(v.lapses, 0) && num(v.due, 0);
}

/** A lesson entry, or null when `lastStep` or `learned` is bad. A missing or bad `seen` is repaired from `lastStep`, never a reason to refuse the document. */
function lessonOf(x: unknown): LessonProgress | null {
  if (!isObj(x) || !int(x.lastStep, 0) || typeof x.learned !== 'boolean') return null;
  const seen = int(x.seen, 0) && x.seen <= MAX_SEEN ? x.seen : x.lastStep >= 1 && x.lastStep <= 52 ? stepBit(x.lastStep) : 0;
  return { lastStep: x.lastStep, learned: x.learned, seen };
}

function isLab(v: unknown): v is LabProgress {
  return isObj(v) && typeof v.code === 'string' && typeof v.ran === 'boolean' && typeof v.passed === 'boolean'
    && (v.schedule === null || isCardState(v.schedule)) && (v.lastPassing === null || typeof v.lastPassing === 'string')
    && typeof v.rebuilding === 'boolean' && typeof v.awaitingGrade === 'boolean';
}

function recordOf<T>(v: unknown, check: (x: unknown) => x is T, keyOk: (k: string) => boolean): v is Record<string, T> {
  return isObj(v) && Object.entries(v).every(([k, x]) => keyOk(k) && check(x));
}

const anyKey = (k: string) => k.length > 0 && k.length < 200;
const cardKeyOk = (k: string) => /^[^/]+\/[^/]+$/.test(k) && k.length < 200;

/** Returns the document when every field has the right shape, otherwise a reason. Never throws. */
export function checkState(v: unknown): { ok: true; state: AppState } | { ok: false; reason: string } {
  if (!isObj(v)) return { ok: false, reason: 'the file is not a JSON object' };
  if (v.version !== VERSION && v.version !== 2) return { ok: false, reason: `the file is not an Anneal progress export (version ${JSON.stringify(v.version ?? null)})` };
  if (!recordOf(v.cards, isCardState, cardKeyOk)) return { ok: false, reason: '"cards" has a bad entry' };
  const entries = isObj(v.lessons) ? Object.entries(v.lessons).map(([k, x]) => [k, anyKey(k) ? lessonOf(x) : null] as const) : null;
  if (!entries || entries.some(([, l]) => l === null)) return { ok: false, reason: '"lessons" has a bad entry' };
  const lessons = Object.fromEntries(entries) as Record<string, LessonProgress>;
  if (!recordOf(v.labs, isLab, anyKey)) return { ok: false, reason: '"labs" has a bad entry' };
  if (!recordOf(v.relearn, (x): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string'), anyKey)) return { ok: false, reason: '"relearn" has a bad entry' };
  if (!Array.isArray(v.reviewDays) || !v.reviewDays.every((d) => typeof d === 'string' && DAY_RE.test(d))) return { ok: false, reason: '"reviewDays" must be a list of YYYY-MM-DD dates' };
  if (!(v.lastLesson === null || typeof v.lastLesson === 'string')) return { ok: false, reason: '"lastLesson" must be a string or null' };
  if (v.theme !== 'auto' && v.theme !== 'light' && v.theme !== 'dark') return { ok: false, reason: '"theme" must be auto, light or dark' };
  // copy only the known fields, so an import never carries extra keys into storage
  const state: AppState = {
    version: VERSION, cards: v.cards, lessons, labs: v.labs, relearn: v.relearn,
    reviewDays: [...new Set(v.reviewDays)].sort(), lastLesson: v.lastLesson, theme: v.theme,
  };
  return { ok: true, state };
}

/** Parses an import file's text. The caller replaces state only on ok. */
export function parseImport(text: string): { ok: true; state: AppState } | { ok: false; reason: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, reason: 'the file is not valid JSON' }; }
  return checkState(raw);
}

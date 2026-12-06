// Pure rules over the progress document: statuses, the Relearn flag, due work, streaks and spaced labs.
import type { ConceptMeta, Content, Course, Lab } from '../content/types.ts';
import { schedule, type Grade } from './sm2.ts';
import { addDays, localDay } from './days.ts';
import { stepBit, type AppState, type LabProgress } from './model.ts';

export type LessonStatus = 'new' | 'progress' | 'learned' | 'relearn';
export const STATUS_NAMES: Record<LessonStatus, string> = { new: 'New', progress: 'In progress', learned: 'Learned', relearn: 'Relearn' };

/** `again`: the last attempt was given up with Show solution, so the lab returns soon. */
export type LabStatus = 'new' | 'started' | 'done' | 'due' | 'again';
export const LAB_STATUS_NAMES: Record<LabStatus, string> = { new: 'Not started', started: 'Started', done: 'Done', due: 'Due', again: 'Due soon' };

/** What the lab rules need of a lesson: its id and, once loaded, its lab. */
export interface LabHost { id: string; lab?: Lab | undefined }

export const cardKey = (conceptId: string, cardId: string) => `${conceptId}/${cardId}`;

export { addDays, localDay };

function withDay(days: string[], day: string): string[] {
  return days.includes(day) ? days : [...days, day].sort();
}

/** Consecutive review days ending today. A streak stays alive until today ends without a review. */
export function streak(days: readonly string[], today: string): number {
  const set = new Set(days);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) { n++; day = addDays(day, -1); }
  return n;
}

/** The concept's pending Relearn cards that still exist in the content. */
export function relearnPending(concept: ConceptMeta, s: AppState): string[] {
  const ids = new Set(concept.cardIds);
  return (s.relearn[concept.id] ?? []).filter((id) => ids.has(id));
}

export function lessonStatus(concept: ConceptMeta, s: AppState): LessonStatus {
  if (relearnPending(concept, s).length) return 'relearn';
  const p = s.lessons[concept.id];
  if (!p) return 'new';
  return p.learned ? 'learned' : 'progress';
}

/** The course that holds a lesson, or undefined when no course lists it. */
export function courseOfLesson(content: Content, id: string | null | undefined): Course | undefined {
  return id ? content.courses.find((c) => c.modules.some((m) => m.lessons.includes(id))) : undefined;
}

/** The lessons of a course in tree order. */
export const courseLessonIds = (course: Course): string[] => course.modules.flatMap((m) => m.lessons);

/**
 * The lesson to continue: the last one opened if unfinished, else the first unfinished one in tree order
 * in the course the learner last opened. A course with nothing left hands over to the next course in tree order.
 */
export function continueLesson(content: Content, s: AppState): ConceptMeta | null {
  const byId = new Map(content.concepts.map((c) => [c.id, c]));
  const last = s.lastLesson ? byId.get(s.lastLesson) : undefined;
  if (last && lessonStatus(last, s) !== 'learned') return last;
  const lastCourse = courseOfLesson(content, last?.id);
  const order = lastCourse ? [lastCourse, ...content.courses.filter((c) => c !== lastCourse)] : content.courses;
  for (const course of order) {
    for (const id of courseLessonIds(course)) {
      const c = byId.get(id);
      if (c && lessonStatus(c, s) !== 'learned') return c;
    }
  }
  return null;
}

const hasSeen = (mask: number, step: number): boolean => Math.floor(mask / stepBit(step)) % 2 === 1;
/** The mask with this 1-based step added. */
export const withStep = (mask: number, step: number): number => (hasSeen(mask, step) ? mask : mask + stepBit(step));
const countSeen = (mask: number, total: number): number => { let n = 0; for (let i = 1; i <= total; i++) if (hasSeen(mask, i)) n++; return n; };
const addSeen = (a: number, b: number, total: number): number => { let m = 0; for (let i = 1; i <= total; i++) if (hasSeen(a, i) || hasSeen(b, i)) m += stepBit(i); return m; };

/**
 * The Learned rule. A lesson is Learned when the learner has seen every step, or has seen the last step
 * and more than half of all steps, counting visits in this and earlier sittings. Jumping to the last dot
 * therefore proves nothing, and a learner who skims past one step still finishes.
 */
export function seenEnough(seen: number, total: number): boolean {
  const n = countSeen(seen, total);
  return total > 0 && (n === total || (hasSeen(seen, total) && n * 2 > total));
}

/**
 * A step the lesson reports. `visited` holds the steps already seen in this sitting, as bits, for step 1:
 * opening a lesson changes nothing, so step 1 is only remembered once the learner moves on.
 * A lesson becomes In progress past step 1 and Learned by the rule in `seenEnough`.
 * Step 0 is a network overview and never counts. A Learned lesson stays Learned when it is opened again.
 */
export function markLessonStep(s: AppState, conceptId: string, step: number, total: number, visited = 0): AppState {
  const prev = s.lessons[conceptId];
  if (step < 1 || step > total || (!prev && step === 1 && total > 1)) return s;
  const seen = addSeen(addSeen(prev?.seen ?? 0, visited, total), stepBit(step), total);
  const learned = (prev?.learned ?? false) || seenEnough(seen, total);
  if (prev && prev.lastStep === step && prev.learned === learned && prev.seen === seen && s.lastLesson === conceptId) return s;
  return { ...s, lastLesson: conceptId, lessons: { ...s.lessons, [conceptId]: { lastStep: step, learned, seen } } };
}

export interface DueCard { concept: ConceptMeta; cardId: string }

export function dueCards(concepts: readonly ConceptMeta[], s: AppState, now: number): DueCard[] {
  return concepts.flatMap((concept) => concept.cardIds
    .filter((cardId) => { const st = s.cards[cardKey(concept.id, cardId)]; return st !== undefined && st.due <= now; })
    .map((cardId) => ({ concept, cardId })));
}

export function dueLabs(concepts: readonly ConceptMeta[], s: AppState, now: number): ConceptMeta[] {
  return concepts.filter((c) => { const sch = c.labTitle !== undefined ? s.labs[c.id]?.schedule : null; return !!sch && sch.due <= now; });
}

/** Flags a concept Relearn: every one of its cards must next be graded Good or Easy. */
function flagRelearn(relearn: AppState['relearn'], concept: ConceptMeta): AppState['relearn'] {
  return { ...relearn, [concept.id]: [...concept.cardIds] };
}

/**
 * The Relearn rule. Again on any card flags the concept and resets the list to all its cards.
 * Good or Easy clears that card from the list. Hard leaves it on the list. An empty list clears the flag.
 */
export function relearnAfterGrade(relearn: AppState['relearn'], concept: ConceptMeta, cardId: string, grade: Grade): AppState['relearn'] {
  if (grade === 1) return flagRelearn(relearn, concept);
  const pending = relearn[concept.id];
  if (!pending || grade === 2) return relearn;
  // a card removed from the content can never be graded, so it must not keep the flag alive
  const ids = new Set(concept.cardIds);
  const rest = pending.filter((id) => id !== cardId && ids.has(id));
  const next = { ...relearn };
  if (rest.length) next[concept.id] = rest; else delete next[concept.id];
  return next;
}

/**
 * A grade. A card that is scheduled but not due yet, as in a concept quiz, keeps its schedule:
 * only the Relearn list changes. Again still schedules it, so it returns for relearning.
 */
export function gradeCard(s: AppState, concept: ConceptMeta, cardId: string, grade: Grade, now: number): AppState {
  const key = cardKey(concept.id, cardId);
  const cur = s.cards[key];
  if (cur && cur.due > now && grade !== 1) return { ...s, relearn: relearnAfterGrade(s.relearn, concept, cardId, grade) };
  return {
    ...s,
    cards: { ...s.cards, [key]: schedule(s.cards[key], grade, now) },
    relearn: relearnAfterGrade(s.relearn, concept, cardId, grade),
    reviewDays: withDay(s.reviewDays, localDay(now)),
  };
}

/**
 * The suggested grade from the key points the learner ticked. Nothing is suggested until a box
 * changes. Then no point suggests Again, some suggest Hard, all suggest Good. Easy is never suggested.
 */
export function suggestGrade(ticked: number, total: number, touched: boolean): Grade | null {
  if (!touched || total <= 0) return null;
  if (ticked <= 0) return 1;
  return ticked >= total ? 3 : 2;
}

/* ---------- spaced labs ---------- */

export function labEntry(s: AppState, concept: LabHost): LabProgress {
  return s.labs[concept.id] ?? {
    code: concept.lab?.starter ?? '', ran: false, passed: false, schedule: null, lastPassing: null, rebuilding: false, awaitingGrade: false,
  };
}

export function labStatus(concept: ConceptMeta, s: AppState, now: number): LabStatus {
  const e = s.labs[concept.id];
  if (!e) return 'new';
  if (e.schedule && e.schedule.due <= now) return 'due';
  if (e.schedule && e.schedule.reps === 0) return 'again';
  if (e.passed) return 'done';
  return 'started';
}

const putLab = (s: AppState, id: string, e: LabProgress): AppState => ({ ...s, labs: { ...s.labs, [id]: e } });

/**
 * Opening a lab changes nothing, except for a due lab: that starts a rebuild. The editor gets the
 * starter code, and the last passing code stays hidden.
 */
export function openLab(s: AppState, concept: LabHost, now: number): AppState {
  const e = s.labs[concept.id];
  if (!concept.lab || !e?.schedule || e.schedule.due > now || e.rebuilding || e.awaitingGrade) return s;
  return putLab(s, concept.id, { ...e, code: concept.lab.starter, ran: false, rebuilding: true });
}

export function saveLabCode(s: AppState, concept: LabHost, code: string): AppState {
  const e = labEntry(s, concept);
  return e.code === code && s.labs[concept.id] ? s : putLab(s, concept.id, { ...e, code });
}

/**
 * A run of `code`. The first full pass schedules the lab as Good. A full pass on a rebuild waits for a grade.
 * It keeps `code` as the last passing code, and never touches the saved editor code: the learner may have
 * typed or reset while the tests ran.
 */
export function recordLabRun(s: AppState, concept: LabHost, code: string, allPassed: boolean, now: number): AppState {
  const e = { ...labEntry(s, concept), ran: true };
  if (allPassed) {
    e.passed = true;
    e.lastPassing = code;
    if (!e.schedule) e.schedule = schedule(null, 3, now);
    else if (e.rebuilding) e.awaitingGrade = true;
  }
  return putLab(s, concept.id, e);
}

export function gradeLab(s: AppState, concept: LabHost, grade: 2 | 3 | 4, now: number): AppState {
  const e = labEntry(s, concept);
  if (!e.awaitingGrade) return s;
  const next = putLab(s, concept.id, { ...e, schedule: schedule(e.schedule, grade, now), rebuilding: false, awaitingGrade: false });
  return { ...next, reviewDays: withDay(next.reviewDays, localDay(now)) };
}

/**
 * Show solution. During a rebuild, after at least one run, it counts as Again:
 * the lab returns the next day and the concept is flagged Relearn. Outside a rebuild it changes nothing.
 */
export function revealLabSolution(s: AppState, concept: ConceptMeta, now: number): AppState {
  const e = labEntry(s, concept);
  if (!e.ran || !e.rebuilding || e.awaitingGrade) return s;
  const next = putLab(s, concept.id, { ...e, schedule: schedule(e.schedule, 1, now), rebuilding: false });
  return { ...next, relearn: flagRelearn(next.relearn, concept), reviewDays: withDay(next.reviewDays, localDay(now)) };
}

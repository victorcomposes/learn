import { describe, expect, it } from 'vitest';
import type { Concept, Content } from '../src/content/types.ts';
import { emptyState, type AppState } from '../src/state/model.ts';
import { startOfDay } from '../src/state/days.ts';
import {
  addDays, continueLesson, courseOfLesson, dueCards, dueLabs, gradeCard, gradeLab, labStatus, lessonStatus, localDay, markLessonStep,
  openLab, recordLabRun, relearnAfterGrade, revealLabSolution, saveLabCode, streak, suggestGrade,
} from '../src/state/rules.ts';

const concept = (id: string, cards = ['c1', 'c2'], lab = true): Concept => ({
  id, track: 'swe', title: id, why: 'w', sources: [], steps: 4, stepTitles: ['a', 'b', 'c', 'd'],
  cards: cards.map((c) => ({ id: c, q: `q ${c}`, a: `a ${c}`, step: 1 })),
  ...(lab ? { lab: { title: 'L', prompt: 'P', hints: [], starter: 'STARTER', solution: 'SOLUTION', tests: 'TESTS' } } : {}),
});
const A = concept('a');
const now = new Date(2026, 11, 5, 10).getTime();
const tomorrow = startOfDay(now, 1);

describe('lesson status', () => {
  it('opening a lesson, or sitting on step 1 or the overview, changes nothing', () => {
    const s = emptyState();
    expect(markLessonStep(s, 'a', 0, 4)).toBe(s);
    expect(markLessonStep(s, 'a', 1, 4)).toBe(s);
    expect(lessonStatus(A, s)).toBe('new');
  });

  it('moves to In progress past step 1, to Learned at the last step, and Relearn wins over all', () => {
    let s = markLessonStep(emptyState(), 'a', 2, 4);
    expect(lessonStatus(A, s)).toBe('progress');
    expect(s.lastLesson).toBe('a');
    s = markLessonStep(s, 'a', 4, 4);
    expect(lessonStatus(A, s)).toBe('learned');
    s = gradeCard(s, A, 'c1', 1, now);
    expect(lessonStatus(A, s)).toBe('relearn');
  });

  it('a Learned lesson opened again stays Learned and is not offered to continue', () => {
    let s = markLessonStep(markLessonStep(emptyState(), 'a', 2, 4), 'a', 4, 4);
    s = markLessonStep(s, 'a', 1, 4);
    expect(s.lessons.a).toEqual({ lastStep: 1, learned: true });
    const content: Content = { sourceHash: '', courses: [{ id: 'c', title: 'C', modules: [{ id: 'm', title: 'M', track: 'swe', lessons: ['a'], planned: [] }] }], concepts: [A] };
    expect(continueLesson(content, s)).toBeNull();
  });

  it('a one-step lesson is Learned at step 1', () => {
    expect(markLessonStep(emptyState(), 'a', 1, 1).lessons.a).toEqual({ lastStep: 1, learned: true });
  });

  it('returns the same object when nothing changes', () => {
    const s = markLessonStep(emptyState(), 'a', 2, 4);
    expect(markLessonStep(s, 'a', 2, 4)).toBe(s);
  });
});

describe('Relearn rule', () => {
  it('flags on Again and clears only when every card is next graded Good or Easy', () => {
    let r = relearnAfterGrade({}, A, 'c1', 1);
    expect(r).toEqual({ a: ['c1', 'c2'] });
    r = relearnAfterGrade(r, A, 'c1', 3);
    expect(r).toEqual({ a: ['c2'] });
    r = relearnAfterGrade(r, A, 'c2', 2); // Hard keeps the card pending
    expect(r).toEqual({ a: ['c2'] });
    r = relearnAfterGrade(r, A, 'c2', 4);
    expect(r).toEqual({});
  });

  it('a second Again resets the list to all cards', () => {
    let r = relearnAfterGrade({}, A, 'c1', 1);
    r = relearnAfterGrade(r, A, 'c1', 3);
    r = relearnAfterGrade(r, A, 'c2', 1);
    expect(r).toEqual({ a: ['c1', 'c2'] });
  });

  it('Good on an unflagged concept changes nothing', () => {
    const r = {};
    expect(relearnAfterGrade(r, A, 'c1', 3)).toBe(r);
  });

  it('ignores card ids the content no longer has', () => {
    const stale = { a: ['c2', 'gone'] };
    expect(relearnAfterGrade(stale, A, 'c2', 3)).toEqual({});
    const s: AppState = { ...emptyState(), relearn: { a: ['gone'] } };
    expect(lessonStatus(A, s)).toBe('new');
  });
});

describe('suggested grade from key points', () => {
  it('suggests nothing until a box changes', () => {
    expect(suggestGrade(0, 3, false)).toBeNull();
    expect(suggestGrade(0, 0, true)).toBeNull();
  });

  it('then suggests Again for none, Hard for some, Good for all, and never Easy', () => {
    expect(suggestGrade(0, 3, true)).toBe(1);
    expect(suggestGrade(1, 3, true)).toBe(2);
    expect(suggestGrade(2, 3, true)).toBe(2);
    expect(suggestGrade(3, 3, true)).toBe(3);
    expect(suggestGrade(2, 2, true)).toBe(3);
    for (let t = 0; t <= 3; t++) expect(suggestGrade(t, 3, true)).not.toBe(4);
  });
});

describe('due work and streaks', () => {
  it('lists scheduled cards that are due from the start of their due day, never unseen ones', () => {
    let s = gradeCard(emptyState(), A, 'c1', 3, now); // Good on a new card: 2 days
    expect(dueCards([A], s, tomorrow)).toEqual([]);
    expect(dueCards([A], s, startOfDay(now, 2)).map((d) => d.cardId)).toEqual(['c1']);
    s = gradeCard(s, A, 'c2', 1, now);
    expect(dueCards([A], s, tomorrow).map((d) => d.cardId)).toEqual(['c2']);
  });

  it('a concept quiz does not advance a card that is not due; Again still schedules it', () => {
    let s = gradeCard(emptyState(), A, 'c1', 3, now);
    const sched = s.cards['a/c1'];
    s = gradeCard(s, A, 'c1', 4, now + 1000);
    expect(s.cards['a/c1']).toBe(sched);
    s = gradeCard(s, A, 'c1', 1, now + 2000);
    expect(s.cards['a/c1']).toMatchObject({ reps: 0, interval: 1, due: tomorrow });
    expect(s.relearn.a).toEqual(['c1', 'c2']);
    // a not-due Good still clears its card from the Relearn list, and leaves the schedule alone
    s = gradeCard(s, A, 'c2', 3, now);
    expect(s.relearn.a).toEqual(['c1']);
    const again = s.cards['a/c1'];
    s = gradeCard(s, A, 'c1', 3, now);
    expect(s.relearn.a).toBeUndefined();
    expect(s.cards['a/c1']).toBe(again);
  });

  it('records the review day and counts the streak', () => {
    const s = gradeCard(emptyState(), A, 'c1', 3, now);
    expect(s.reviewDays).toEqual([localDay(now)]);
    expect(streak(['2026-12-03', '2026-12-04', '2026-12-05'], '2026-12-05')).toBe(3);
    expect(streak(['2026-12-03', '2026-12-04'], '2026-12-05')).toBe(2); // alive until today ends
    expect(streak(['2026-12-02', '2026-12-04'], '2026-12-05')).toBe(1);
    expect(streak(['2026-12-01'], '2026-12-05')).toBe(0);
    expect(streak(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2); // across a month end
    expect(streak(['2026-03-28', '2026-03-29'], '2026-03-29')).toBe(2); // across a daylight saving change
  });

  it('adds days by calendar, across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-05', -6)).toBe('2026-11-29');
  });

  it('continues the last unfinished lesson, else the first unfinished in course order', () => {
    const B = concept('b');
    const content: Content = { sourceHash: '', courses: [{ id: 'c', title: 'C', modules: [{ id: 'm', title: 'M', track: 'swe', lessons: ['a', 'b'], planned: [] }] }], concepts: [A, B] };
    let s: AppState = emptyState();
    expect(continueLesson(content, s)?.id).toBe('a');
    s = markLessonStep(s, 'b', 2, 4);
    expect(continueLesson(content, s)?.id).toBe('b');
    s = markLessonStep(markLessonStep(s, 'b', 4, 4), 'a', 4, 4);
    expect(continueLesson(content, s)).toBeNull();
  });

  it('continues in the course the learner last opened, then falls back to the next course in tree order', () => {
    const [x, y, z] = [concept('x'), concept('y'), concept('z')] as [Concept, Concept, Concept];
    const mod = (id: string, lessons: string[]) => ({ id, title: id, track: 'swe' as const, lessons, planned: [] });
    const content: Content = {
      sourceHash: '',
      courses: [
        { id: 'one', title: 'One', modules: [mod('m1', ['x'])] },
        { id: 'two', title: 'Two', modules: [mod('m2', ['y']), mod('m3', ['z'])] },
        { id: 'empty', title: 'Empty', modules: [{ id: 'm4', title: 'm4', track: 'data', lessons: [], planned: ['Later'] }] },
      ],
      concepts: [x, y, z],
    };
    let s: AppState = emptyState();
    expect(continueLesson(content, s)?.id).toBe('x');
    // finish y in course two: the next lesson is z, not x
    s = markLessonStep(s, 'y', 4, 4);
    expect(continueLesson(content, s)?.id).toBe('z');
    // finish z too: course two is done, so the first unfinished lesson of another course comes next
    s = markLessonStep(s, 'z', 4, 4);
    expect(continueLesson(content, s)?.id).toBe('x');
    s = markLessonStep(s, 'x', 4, 4);
    expect(continueLesson(content, s)).toBeNull();
    expect(courseOfLesson(content, 'z')?.id).toBe('two');
    expect(courseOfLesson(content, 'nope')).toBeUndefined();
    expect(courseOfLesson(content, null)).toBeUndefined();
  });
});

describe('spaced labs', () => {
  const passOnce = () => recordLabRun(emptyState(), A, 'MINE', true, now);

  it('opening a lab that is not due changes nothing', () => {
    const s = emptyState();
    expect(openLab(s, A, now)).toBe(s);
    expect(labStatus(A, s, now)).toBe('new');
    const p = passOnce();
    expect(openLab(p, A, now)).toBe(p);
  });

  it('the first full pass schedules the lab as Good, due 2 days later from the start of the day', () => {
    const s = passOnce();
    const e = s.labs.a;
    expect(e?.passed).toBe(true);
    expect(e?.lastPassing).toBe('MINE');
    expect(e?.schedule?.due).toBe(startOfDay(now, 2));
    expect(labStatus(A, s, now)).toBe('done');
    expect(dueLabs([A], s, startOfDay(now, 2)).map((c) => c.id)).toEqual(['a']);
  });

  it('a run never overwrites the saved editor code', () => {
    let s = saveLabCode(emptyState(), A, 'TYPED AFTER THE RUN STARTED');
    s = recordLabRun(s, A, 'CODE THAT RAN', true, now);
    expect(s.labs.a?.code).toBe('TYPED AFTER THE RUN STARTED');
    expect(s.labs.a?.lastPassing).toBe('CODE THAT RAN');
  });

  it('a failed run does not schedule', () => {
    const s = recordLabRun(emptyState(), A, 'X', false, now);
    expect(s.labs.a?.schedule).toBeNull();
    expect(labStatus(A, s, now)).toBe('started');
  });

  it('a due lab opens with the starter code and keeps the passing code hidden', () => {
    const later = startOfDay(now, 2);
    const s = openLab(passOnce(), A, later);
    expect(s.labs.a).toMatchObject({ code: 'STARTER', ran: false, rebuilding: true, lastPassing: 'MINE' });
    // reopening during the rebuild keeps the learner's new work
    const typed = saveLabCode(s, A, 'NEW WORK');
    expect(openLab(typed, A, later)).toBe(typed);
  });

  it('a rebuild that passes asks for a grade, and the grade reschedules', () => {
    const later = startOfDay(now, 2) + 9 * 3_600_000;
    let s = recordLabRun(openLab(passOnce(), A, later), A, 'REBUILT', true, later);
    expect(s.labs.a).toMatchObject({ awaitingGrade: true, lastPassing: 'REBUILT' });
    expect(s.labs.a?.schedule?.due).toBe(startOfDay(now, 2)); // unchanged until graded
    s = gradeLab(s, A, 3, later);
    expect(s.labs.a).toMatchObject({ awaitingGrade: false, rebuilding: false });
    expect(s.labs.a?.schedule?.interval).toBe(5); // 2 d x ease 2.5
    expect(s.labs.a?.schedule?.due).toBe(startOfDay(later, 5));
    expect(s.reviewDays).toContain(localDay(later));
  });

  it('a grade outside a rebuild does nothing', () => {
    const s = passOnce();
    expect(gradeLab(s, A, 4, now)).toBe(s);
  });

  it('Show solution on a rebuild counts as Again, flags Relearn, returns the lab tomorrow and does not read as Done', () => {
    const later = startOfDay(now, 2) + 9 * 3_600_000;
    let s = openLab(passOnce(), A, later);
    expect(revealLabSolution(s, A, later)).toBe(s); // needs one run first
    s = recordLabRun(s, A, 'WRONG', false, later);
    s = revealLabSolution(s, A, later);
    expect(s.labs.a).toMatchObject({ rebuilding: false, lastPassing: 'MINE' });
    expect(s.labs.a?.schedule).toMatchObject({ reps: 0, interval: 1, lapses: 1, due: startOfDay(later, 1) });
    expect(labStatus(A, s, later)).toBe('again');
    expect(labStatus(A, s, startOfDay(later, 1))).toBe('due');
    expect(lessonStatus(A, s)).toBe('relearn');
    expect(s.relearn.a).toEqual(['c1', 'c2']);
  });

  it('Show solution while first learning changes nothing', () => {
    const s = recordLabRun(emptyState(), A, 'X', false, now);
    expect(revealLabSolution(s, A, now)).toBe(s);
  });

  it('a concept without a lab is never due and cannot be opened', () => {
    const N = concept('n', ['c1'], false);
    expect(openLab(emptyState(), N, now)).toEqual(emptyState());
    expect(dueLabs([N], emptyState(), now)).toEqual([]);
  });
});

// A small in-memory search over lesson titles, card questions, cheatsheet text and lab titles.
import type { Concept } from '../content/types.ts';

export type HitKind = 'lesson' | 'card' | 'cheatsheet' | 'lab';
export const KIND_NAMES: Record<HitKind, string> = { lesson: 'Lesson', card: 'Card', cheatsheet: 'Cheatsheet', lab: 'Lab' };

export interface SearchEntry {
  id: string;
  kind: HitKind;
  title: string;
  /** The title of the course the lesson belongs to, or an empty string. */
  course: string;
  /** Where the entry belongs, shown under the title. */
  context: string;
  href: string;
  /** Lowercased title and body, for matching. */
  hay: string;
  titleHay: string;
}

const norm = (s: string) => s.toLowerCase().replace(/[`*]/g, '');

/** `courseTitles` maps a concept id to the title of its course. */
export function buildIndex(concepts: readonly Concept[], courseTitles: ReadonlyMap<string, string> = new Map()): SearchEntry[] {
  const out: SearchEntry[] = [];
  const add = (e: Omit<SearchEntry, 'hay' | 'titleHay'>, body: string) => out.push({ ...e, hay: norm(`${e.title} ${body}`), titleHay: norm(e.title) });
  for (const c of concepts) {
    const course = courseTitles.get(c.id) ?? '';
    add({ id: `lesson:${c.id}`, kind: 'lesson', title: c.title, course, context: `${c.steps} steps`, href: `#/learn/${c.id}` }, `${c.why} ${c.stepTitles.join(' ')}`);
    // a card opens the concept quiz at that card
    for (const card of c.cards) add({ id: `card:${c.id}/${card.id}`, kind: 'card', title: card.q, course, context: c.title, href: `#/review/${c.id}/${card.id}` }, `${card.a} ${(card.points ?? []).join(' ')}`);
    if (c.cheatsheet) add({ id: `sheet:${c.id}`, kind: 'cheatsheet', title: c.title, course, context: c.cheatsheet.summary.replace(/[`*]/g, ''), href: `#/cheatsheets/${c.id}` }, `${c.cheatsheet.summary} ${c.cheatsheet.points.join(' ')} ${c.cheatsheet.pitfalls.join(' ')}`);
    if (c.lab) add({ id: `lab:${c.id}`, kind: 'lab', title: c.lab.title, course, context: c.title, href: `#/labs/${c.id}` }, `${c.lab.prompt} ${c.lab.hints.join(' ')}`);
  }
  return out;
}

/** Every word of the query must appear. Title matches rank first, then lessons before other kinds. */
export function search(index: readonly SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const order: Record<HitKind, number> = { lesson: 0, lab: 1, cheatsheet: 2, card: 3 };
  return index
    .filter((e) => words.every((w) => e.hay.includes(w)))
    .map((e) => ({ e, score: words.filter((w) => e.titleHay.includes(w)).length * 10 + (e.titleHay.startsWith(words[0] ?? '') ? 5 : 0) - order[e.kind] }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.e);
}

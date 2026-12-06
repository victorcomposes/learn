import { useCallback, useEffect, useMemo, useState } from 'react';
import raw from '../generated/content.json';
import type { Concept, ConceptBody, ConceptMeta, Content, Course, CourseModule } from './types.ts';

// shortcut: the content build validated this file, so it is cast instead of parsed again at start-up
export const content = raw as Content;

export const conceptById = new Map<string, ConceptMeta>(content.concepts.map((c) => [c.id, c]));
export const moduleOf = new Map<string, CourseModule>(content.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((id) => [id, m] as const))));
export const courseOf = new Map<string, Course>(content.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((id) => [id, c] as const))));

/** The concepts of one module in tree order. */
export function moduleConcepts(module: CourseModule): ConceptMeta[] {
  return module.lessons.map((id) => conceptById.get(id)).filter((c): c is ConceptMeta => !!c);
}

/** The concepts of one course in tree order. */
export function courseConcepts(course: Course): ConceptMeta[] {
  return course.modules.flatMap(moduleConcepts);
}

/** Concepts in tree order, across every course. */
export const orderedConcepts: ConceptMeta[] = content.courses.flatMap(courseConcepts);

export interface ModuleGroup { module: CourseModule; concepts: ConceptMeta[] }
export interface CourseGroup { course: Course; modules: ModuleGroup[] }

/** Concepts that pass `keep`, grouped by course and then by module in tree order. Empty modules and courses are left out. */
export function groupByCourse(keep: (c: ConceptMeta) => boolean): CourseGroup[] {
  return content.courses
    .map((course) => ({ course, modules: course.modules.map((module) => ({ module, concepts: moduleConcepts(module).filter(keep) })).filter((g) => g.concepts.length > 0) }))
    .filter((g) => g.modules.length > 0);
}

export function nextConcept(id: string): ConceptMeta | null {
  const i = orderedConcepts.findIndex((c) => c.id === id);
  return i >= 0 ? orderedConcepts[i + 1] ?? null : null;
}

export const lessonUrl = (id: string, params: Record<string, string>) =>
  `lessons/${encodeURIComponent(id)}.html?${new URLSearchParams({ embed: '1', ...params }).toString()}`;

/* ---------- the text of a lesson, loaded on demand ---------- */

// one chunk per concept: Vite splits each JSON file the glob names
const loaders = import.meta.glob<ConceptBody>('../generated/concepts/*.json', { import: 'default' });
const cache = new Map<string, Promise<Concept>>();
/** Lessons whose text has loaded. `useConcepts` reads it, so a cached lesson renders on the first pass. */
const loaded = new Map<string, Concept>();

/** Loads one lesson's cards, cheatsheet and lab. A failed load is not cached, so a retry fetches again. */
export function loadConcept(id: string): Promise<Concept> {
  const hit = cache.get(id);
  if (hit) return hit;
  const meta = conceptById.get(id);
  const load = loaders[`../generated/concepts/${id}.json`];
  const p: Promise<Concept> = meta && load
    ? load().then((body) => { const c = { ...meta, ...body }; loaded.set(id, c); return c; })
    : Promise.reject(new Error(`The lesson "${id}" has no text file`));
  cache.set(id, p);
  p.catch(() => { cache.delete(id); });
  return p;
}

export type Loaded<T> = { status: 'loading' } | { status: 'error'; retry: () => void } | { status: 'ready'; value: T };

/** Loads the text of these lessons. The list may be empty. Only the ids matter, not the array identity. */
export function useConcepts(ids: readonly string[]): Loaded<Map<string, Concept>> {
  const key = ids.join('\n');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; attempt: number; value: Map<string, Concept> | 'error' } | null>(null);
  // every lesson already loaded: no loading state at all
  const cached = useMemo(() => {
    const list = key ? key.split('\n').map((id) => loaded.get(id)) : [];
    return list.every((c) => c !== undefined) ? new Map((list as Concept[]).map((c) => [c.id, c])) : null;
  }, [key]);
  useEffect(() => {
    if (cached) return;
    let live = true;
    Promise.all(key.split('\n').map(loadConcept))
      .then((list) => { if (live) setResult({ key, attempt, value: new Map(list.map((c) => [c.id, c])) }); })
      .catch(() => { if (live) setResult({ key, attempt, value: 'error' }); });
    return () => { live = false; };
  }, [key, attempt, cached]);
  const retry = useCallback(() => { setResult(null); setAttempt((n) => n + 1); }, []);
  const done = result !== null && result.key === key && result.attempt === attempt;
  // the loading heading is gone when a load ends, so focus would fall to the page: move it to the new heading
  useEffect(() => {
    if (!done) return;
    const a = document.activeElement;
    if (!a || a === document.body) document.querySelector<HTMLElement>('main h1[tabindex="-1"]')?.focus({ preventScroll: true });
  }, [done, key]);
  if (done) return result.value === 'error' ? { status: 'error', retry } : { status: 'ready', value: result.value };
  return cached ? { status: 'ready', value: cached } : { status: 'loading' };
}

export function useConcept(id: string): Loaded<Concept> {
  const r = useConcepts([id]);
  if (r.status !== 'ready') return r;
  const c = r.value.get(id);
  return c ? { status: 'ready', value: c } : { status: 'error', retry: () => undefined };
}

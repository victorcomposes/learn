import raw from '../generated/content.json';
import type { Concept, Content, CourseModule } from './types.ts';

// shortcut: the content build validated this file, so it is cast instead of parsed again at start-up
export const content = raw as Content;

export const conceptById = new Map<string, Concept>(content.concepts.map((c) => [c.id, c]));
export const moduleOf = new Map<string, CourseModule>(content.course.flatMap((m) => m.lessons.map((id) => [id, m] as const)));

/** Concepts in course order. */
export const orderedConcepts: Concept[] = content.course.flatMap((m) => m.lessons.map((id) => conceptById.get(id)).filter((c): c is Concept => !!c));

export function nextConcept(id: string): Concept | null {
  const i = orderedConcepts.findIndex((c) => c.id === id);
  return i >= 0 ? orderedConcepts[i + 1] ?? null : null;
}

export const lessonUrl = (id: string, params: Record<string, string>) =>
  `lessons/${encodeURIComponent(id)}.html?${new URLSearchParams({ embed: '1', ...params }).toString()}`;

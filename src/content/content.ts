import raw from '../generated/content.json';
import type { Concept, Content, Course, CourseModule } from './types.ts';

// shortcut: the content build validated this file, so it is cast instead of parsed again at start-up
export const content = raw as Content;

export const conceptById = new Map<string, Concept>(content.concepts.map((c) => [c.id, c]));
export const moduleOf = new Map<string, CourseModule>(content.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((id) => [id, m] as const))));
export const courseOf = new Map<string, Course>(content.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((id) => [id, c] as const))));

/** The concepts of one course in tree order. */
export function courseConcepts(course: Course): Concept[] {
  return course.modules.flatMap((m) => m.lessons.map((id) => conceptById.get(id)).filter((c): c is Concept => !!c));
}

/** Concepts in tree order, across every course. */
export const orderedConcepts: Concept[] = content.courses.flatMap(courseConcepts);

/** Concepts that pass `keep`, grouped by course in tree order. Courses with none are left out. */
export function groupByCourse(keep: (c: Concept) => boolean): { course: Course; concepts: Concept[] }[] {
  return content.courses.map((course) => ({ course, concepts: courseConcepts(course).filter(keep) })).filter((g) => g.concepts.length > 0);
}

export function nextConcept(id: string): Concept | null {
  const i = orderedConcepts.findIndex((c) => c.id === id);
  return i >= 0 ? orderedConcepts[i + 1] ?? null : null;
}

export const lessonUrl = (id: string, params: Record<string, string>) =>
  `lessons/${encodeURIComponent(id)}.html?${new URLSearchParams({ embed: '1', ...params }).toString()}`;

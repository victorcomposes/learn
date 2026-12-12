export const TRACKS = ['swe', 'security', 'devops', 'data', 'mind', 'eng'] as const;
export type Track = (typeof TRACKS)[number];

export const TRACK_NAMES: Record<Track, string> = {
  swe: 'Software engineering',
  security: 'Security',
  devops: 'DevOps',
  data: 'Data systems',
  mind: 'Mind and reasoning',
  eng: 'Engineering fundamentals',
};

export interface Card {
  id: string;
  q: string;
  a: string;
  /** 1-based index into the lesson steps */
  step: number;
  /** 2 or 3 points a full answer needs. The review screen turns them into checkboxes. */
  points?: string[];
}

export interface Cheatsheet {
  summary: string;
  points: string[];
  pitfalls: string[];
}

export interface LabMeta {
  title: string;
  prompt: string;
  hints: string[];
}

/** A lab with its three source files inlined by the content build. */
export interface Lab extends LabMeta {
  starter: string;
  solution: string;
  tests: string;
}

/**
 * What the main bundle holds for each lesson: enough for the tree, Today, the lesson bar and the review rules.
 * The cards, cheatsheet and lab text load on demand as a `ConceptBody`.
 */
export interface ConceptMeta {
  id: string;
  track: Track;
  title: string;
  why: string;
  steps: number;
  /** Card ids, in order. The review rules read the ids, and the quiz button reads the count. */
  cardIds: string[];
  /** The cheatsheet's summary line and counts, for the Cheatsheets list. Absent when there is no cheatsheet. */
  sheet?: { summary: string; points: number; pitfalls: number };
  /** The lab's title. Absent when there is no lab. */
  labTitle?: string;
}

/** The text of one lesson that loads on demand, from `src/generated/concepts/<id>.json`. */
export interface ConceptBody {
  sources: string[];
  stepTitles: string[];
  cards: Card[];
  cheatsheet?: Cheatsheet;
  lab?: Lab;
}

export type Concept = ConceptMeta & ConceptBody;

/** A concept as the content build holds it, before it is split. */
export type BuiltConcept = Omit<ConceptMeta, 'cardIds' | 'sheet' | 'labTitle'> & ConceptBody;

/** Splits a built concept into its index entry and its on-demand body. */
export function splitConcept(c: BuiltConcept): { meta: ConceptMeta; body: ConceptBody } {
  const meta: ConceptMeta = { id: c.id, track: c.track, title: c.title, why: c.why, steps: c.steps, cardIds: c.cards.map((x) => x.id) };
  if (c.cheatsheet) meta.sheet = { summary: c.cheatsheet.summary, points: c.cheatsheet.points.length, pitfalls: c.cheatsheet.pitfalls.length };
  if (c.lab) meta.labTitle = c.lab.title;
  const body: ConceptBody = { sources: c.sources, stepTitles: c.stepTitles, cards: c.cards };
  if (c.cheatsheet) body.cheatsheet = c.cheatsheet;
  if (c.lab) body.lab = c.lab;
  return { meta, body };
}

export interface CourseModule {
  id: string;
  title: string;
  track: Track;
  /** A heading that groups consecutive modules, for example a part of a book. */
  part?: string;
  /** Built lessons, as concept ids. May be empty while `planned` holds titles. */
  lessons: string[];
  planned: string[];
}

export interface Course {
  id: string;
  title: string;
  /** One quiet line shown at the top of the course. */
  note?: string;
  modules: CourseModule[];
}

export interface Content {
  /** sha256 of the content sources this file was built from. */
  sourceHash: string;
  courses: Course[];
  concepts: ConceptMeta[];
}

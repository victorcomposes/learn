export const TRACKS = ['swe', 'security', 'devops', 'data'] as const;
export type Track = (typeof TRACKS)[number];

export const TRACK_NAMES: Record<Track, string> = {
  swe: 'Software engineering',
  security: 'Security',
  devops: 'DevOps',
  data: 'Data systems',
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

export interface Concept {
  id: string;
  track: Track;
  title: string;
  why: string;
  sources: string[];
  steps: number;
  stepTitles: string[];
  cards: Card[];
  cheatsheet?: Cheatsheet;
  lab?: Lab;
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
  concepts: Concept[];
}

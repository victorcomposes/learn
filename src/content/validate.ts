// Validation for concepts/*.json and course.json. Pure, so the content build (Node) and the tests share it.
import { TRACKS, type Track } from './types.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isTrack = (v: unknown): v is Track => typeof v === 'string' && (TRACKS as readonly string[]).includes(v);
const ID = /^[a-z0-9][a-z0-9-]*$/;
/** `#/learn/module/<id>` opens the tree at a module, so no concept may have this id. */
const RESERVED_ID = 'module';
/** The progress document keeps the steps a learner has seen as one number, one bit per step. Keep it far below 2^52. */
export const MAX_STEPS = 30;

function unknownKeys(o: Obj, allowed: readonly string[], where: string): string[] {
  return Object.keys(o).filter((k) => !allowed.includes(k)).map((k) => `${where} has an unknown field "${k}", allowed: ${allowed.join(', ')}`);
}

function textList(v: unknown, where: string, min: number, max: number): string[] {
  if (!Array.isArray(v)) return [`${where} must be an array of ${min} to ${max} strings`];
  const errs: string[] = [];
  if (v.length < min || v.length > max) errs.push(`${where} has ${v.length} items, use ${min} to ${max}`);
  v.forEach((s, i) => { if (!isText(s)) errs.push(`${where}[${i}] must be a non-empty string`); });
  return errs;
}

export interface ConceptReport {
  /** Problems that make the whole concept unusable. */
  core: string[];
  /** Problems in the optional "cheatsheet" key. The build drops the cheatsheet and keeps the concept. */
  cheatsheet: string[];
  /** Problems in the optional "lab" key. The build drops the lab and keeps the concept. */
  lab: string[];
  /** Problems in a card's optional "points", by card index. The build drops those points and keeps the card. */
  points: Map<number, string[]>;
}

export const POINT_MAX = 90;

export function validateCardPoints(v: unknown, where: string): string[] {
  const errs = textList(v, `${where} "points"`, 2, 3);
  if (Array.isArray(v)) v.forEach((s, i) => { if (typeof s === 'string' && s.length > POINT_MAX) errs.push(`${where} "points"[${i}] is ${s.length} characters, the limit is ${POINT_MAX}`); });
  return errs;
}

export const SUMMARY_MAX = 160;

export function validateCheatsheet(v: unknown): string[] {
  if (!isObj(v)) return ['"cheatsheet" must be an object'];
  const errs = unknownKeys(v, ['summary', 'points', 'pitfalls'], '"cheatsheet"');
  if (!isText(v.summary)) errs.push('"cheatsheet.summary" must be a non-empty string');
  else if (v.summary.length > SUMMARY_MAX) errs.push(`"cheatsheet.summary" is ${v.summary.length} characters, the limit is ${SUMMARY_MAX}`);
  errs.push(...textList(v.points, '"cheatsheet.points"', 3, 6));
  errs.push(...textList(v.pitfalls, '"cheatsheet.pitfalls"', 1, 3));
  return errs;
}

export function validateLabMeta(v: unknown): string[] {
  if (!isObj(v)) return ['"lab" must be an object'];
  const errs = unknownKeys(v, ['title', 'prompt', 'hints'], '"lab"');
  if (!isText(v.title)) errs.push('"lab.title" must be a non-empty string');
  if (!isText(v.prompt)) errs.push('"lab.prompt" must be a non-empty string');
  if (v.hints !== undefined) errs.push(...textList(v.hints, '"lab.hints"', 0, 3));
  return errs;
}

export function validateConcept(c: unknown, fileId?: string): ConceptReport {
  const report: ConceptReport = { core: [], cheatsheet: [], lab: [], points: new Map() };
  const errs = report.core;
  if (!isObj(c)) { errs.push('concept is not a JSON object'); return report; }
  for (const k of ['id', 'track', 'title', 'why']) if (!isText(c[k])) errs.push(`missing or empty field "${k}"`);
  if (isText(c.id)) {
    if (!ID.test(c.id)) errs.push(`id "${c.id}" must use lowercase letters, digits and "-"`);
    if (c.id === RESERVED_ID) errs.push(`id "${c.id}" is reserved for the route #/learn/module/<id>`);
    if (fileId !== undefined && c.id !== fileId) errs.push(`id "${c.id}" must equal the file name "${fileId}"`);
  }
  if (isText(c.track) && !isTrack(c.track)) errs.push(`unknown track "${c.track}", use one of ${TRACKS.join(', ')}`);
  if (c.sources !== undefined && !(Array.isArray(c.sources) && c.sources.every((s) => typeof s === 'string' && /^https?:\/\//.test(s)))) {
    errs.push('"sources" must be an array of http(s) URLs');
  }
  const lesson = c.lesson;
  const steps = isObj(lesson) && Array.isArray(lesson.steps) ? lesson.steps.length : 0;
  if (!isObj(lesson)) errs.push('missing field "lesson"');
  else if (steps === 0) errs.push('"lesson.steps" must be a non-empty array');
  else if (steps > MAX_STEPS) errs.push(`"lesson.steps" has ${steps} steps, the limit is ${MAX_STEPS}`);
  if (!Array.isArray(c.cards) || c.cards.length === 0) errs.push('"cards" must be a non-empty array');
  else {
    const seen = new Set<string>();
    c.cards.forEach((card: unknown, i: number) => {
      const where = `cards[${i}]`;
      if (!isObj(card)) { errs.push(`${where} is not an object`); return; }
      for (const k of ['id', 'q', 'a']) if (!isText(card[k])) errs.push(`${where} missing or empty field "${k}"`);
      if (isText(card.id)) {
        if (!ID.test(card.id)) errs.push(`${where} id "${card.id}" must use lowercase letters, digits and "-"`);
        if (seen.has(card.id)) errs.push(`${where} duplicate card id "${card.id}"`);
        seen.add(card.id);
      }
      if (typeof card.step !== 'number' || !Number.isInteger(card.step)) errs.push(`${where} "step" must be an integer`);
      else if (steps > 0 && (card.step < 1 || card.step > steps)) errs.push(`${where} step ${card.step} is out of range 1..${steps}`);
      if (card.points !== undefined) { const pe = validateCardPoints(card.points, where); if (pe.length) report.points.set(i, pe); }
    });
  }
  if (c.cheatsheet !== undefined) report.cheatsheet = validateCheatsheet(c.cheatsheet);
  if (c.lab !== undefined) report.lab = validateLabMeta(c.lab);
  return report;
}

/**
 * Checks course.json against the concepts on disk.
 * `concepts` maps each concept file id to its track, or to null when the concept failed validation.
 * course.json is `{ "courses": [ { id, title, note?, modules: [ { id, title, track, part?, lessons, planned } ] } ] }`.
 */
export function validateCourse(course: unknown, concepts: ReadonlyMap<string, Track | null>): string[] {
  if (!isObj(course) || !Array.isArray(course.courses) || course.courses.length === 0) return ['course.json must be { "courses": [ ... ] } with at least one course'];
  const errs = unknownKeys(course, ['courses'], 'course.json');
  const courseIds = new Set<string>();
  const moduleIds = new Set<string>();
  const placed = new Map<string, string>();
  course.courses.forEach((c: unknown, ci: number) => {
    const cw = `courses[${ci}]`;
    if (!isObj(c)) { errs.push(`${cw} is not an object`); return; }
    errs.push(...unknownKeys(c, ['id', 'title', 'note', 'modules'], cw));
    if (!isText(c.id) || !ID.test(c.id)) errs.push(`${cw} "id" must use lowercase letters, digits and "-"`);
    else if (courseIds.has(c.id)) errs.push(`${cw} duplicate course id "${c.id}"`);
    else courseIds.add(c.id);
    if (!isText(c.title)) errs.push(`${cw} missing or empty field "title"`);
    if (c.note !== undefined && !isText(c.note)) errs.push(`${cw} "note" must be a non-empty string`);
    if (!Array.isArray(c.modules) || c.modules.length === 0) { errs.push(`${cw} "modules" must be an array with at least one module`); return; }
    // a part names a run of neighbouring modules, so it may not return after another part
    const closedParts = new Set<string>();
    let openPart: string | undefined;
    c.modules.forEach((m: unknown, i: number) => {
      const where = `${cw}.modules[${i}]`;
      if (!isObj(m)) { errs.push(`${where} is not an object`); return; }
      errs.push(...unknownKeys(m, ['id', 'title', 'track', 'part', 'lessons', 'planned'], where));
      if (!isText(m.id) || !ID.test(m.id)) errs.push(`${where} "id" must use lowercase letters, digits and "-"`);
      else if (moduleIds.has(m.id)) errs.push(`${where} duplicate module id "${m.id}"`);
      else moduleIds.add(m.id);
      if (!isText(m.title)) errs.push(`${where} missing or empty field "title"`);
      if (!isTrack(m.track)) errs.push(`${where} unknown track "${String(m.track)}", use one of ${TRACKS.join(', ')}`);
      if (m.part !== undefined && !isText(m.part)) errs.push(`${where} "part" must be a non-empty string`);
      const part = isText(m.part) ? m.part : undefined;
      if (part !== openPart) {
        if (openPart !== undefined) closedParts.add(openPart);
        if (part !== undefined && closedParts.has(part)) errs.push(`${where} part "${part}" returns after another part, keep a part's modules together`);
        openPart = part;
      }
      if (!Array.isArray(m.lessons)) errs.push(`${where} "lessons" must be an array of concept ids`);
      else m.lessons.forEach((id: unknown, j: number) => {
        if (typeof id !== 'string' || !concepts.has(id)) { errs.push(`${where}.lessons[${j}] "${String(id)}" is not a concept in concepts/`); return; }
        const other = placed.get(id);
        if (other !== undefined) errs.push(`${where}.lessons[${j}] "${id}" is already in module "${other}"`);
        placed.set(id, String(m.id));
        const track = concepts.get(id);
        if (track && isTrack(m.track) && track !== m.track) errs.push(`${where}.lessons[${j}] "${id}" has track "${track}", but the module has track "${m.track}"`);
      });
      if (!Array.isArray(m.planned) || !m.planned.every(isText)) errs.push(`${where} "planned" must be an array of lesson titles`);
      else if (Array.isArray(m.lessons) && m.lessons.length === 0 && m.planned.length === 0) errs.push(`${where} has no lessons and no planned titles`);
    });
  });
  for (const id of concepts.keys()) if (!placed.has(id)) errs.push(`concept "${id}" is in no module, add it to a module's "lessons"`);
  return errs;
}

/** Lab source files are ES modules with no imports, so they run unchanged in Node and in a Blob-URL worker. */
export function importProblems(source: string, file: string): string[] {
  const errs: string[] = [];
  if (/^\s*import[\s{*'"]/m.test(source) || /\bimport\s*\(/.test(source)) errs.push(`${file} must not import anything`);
  if (/^\s*export\s[^;]*\bfrom\s*['"]/m.test(source)) errs.push(`${file} must not re-export from another module`);
  return errs;
}

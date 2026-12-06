import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { importProblems, validateConcept, validateCourse } from '../src/content/validate.ts';
import type { Track } from '../src/content/types.ts';
import { proveLab } from '../scripts/labproof.ts';

const good = (): Record<string, unknown> & { cards: Record<string, unknown>[] } => ({
  id: 'x', track: 'swe', title: 'X', why: 'Why.',
  lesson: { steps: [{}, {}, {}] },
  cards: [{ id: 'c1', q: 'Q', a: 'A', step: 3 }],
});
const core = (c: unknown, id = 'x') => validateConcept(c, id).core.join(' | ');

describe('concept validation', () => {
  it('accepts a valid concept without the optional keys', () => {
    expect(validateConcept(good(), 'x')).toEqual({ core: [], cheatsheet: [], lab: [], points: new Map() });
  });

  it('rejects bad cards, fields, tracks, ids and sources', () => {
    let c = good(); (c.cards[0] as Record<string, unknown>).step = 4;
    expect(core(c)).toMatch(/out of range/);
    c = good(); (c.cards[0] as Record<string, unknown>).step = 0;
    expect(core(c)).toMatch(/out of range/);
    c = good(); c.cards.push({ id: 'c1', q: 'Q2', a: 'A2', step: 1 });
    expect(core(c)).toMatch(/duplicate card id/);
    c = good(); (c.cards[0] as Record<string, unknown>).id = 'C 1/x';
    expect(core(c)).toMatch(/id "C 1\/x" must use lowercase/);
    c = good(); delete c.why;
    expect(core(c)).toMatch(/"why"/);
    c = good(); c.track = 'cooking';
    expect(core(c)).toMatch(/unknown track/);
    expect(core(good(), 'other')).toMatch(/must equal the file name/);
    c = good(); c.sources = ['not a url'];
    expect(core(c)).toMatch(/sources/);
    expect(core([])).toMatch(/not a JSON object/);
  });

  it('limits a lesson to 30 steps', () => {
    const c = good();
    c.lesson = { steps: Array.from({ length: 30 }, () => ({})) };
    expect(core(c)).toBe('');
    c.lesson = { steps: Array.from({ length: 31 }, () => ({})) };
    expect(core(c)).toMatch(/31 steps, the limit is 30/);
  });

  it('reserves the id "module" for the route #/learn/module/<id>', () => {
    const c = good(); c.id = 'module';
    expect(core(c, 'module')).toMatch(/reserved/);
  });

  it('checks the cheatsheet separately from the concept', () => {
    const c = good();
    c.cheatsheet = { summary: 's'.repeat(161), points: ['a', 'b'], pitfalls: [], extra: 1 };
    const r = validateConcept(c, 'x');
    expect(r.core).toEqual([]);
    expect(r.cheatsheet.join(' | ')).toMatch(/161 characters, the limit is 160/);
    expect(r.cheatsheet.join(' | ')).toMatch(/points" has 2 items, use 3 to 6/);
    expect(r.cheatsheet.join(' | ')).toMatch(/pitfalls" has 0 items, use 1 to 3/);
    expect(r.cheatsheet.join(' | ')).toMatch(/unknown field "extra"/);
    c.cheatsheet = { summary: 'Short.', points: ['a', 'b', 'c'], pitfalls: ['p'] };
    expect(validateConcept(c, 'x').cheatsheet).toEqual([]);
  });

  it('checks card points separately, by card', () => {
    const c = good();
    c.cards[0]!.points = ['Cache is empty', 'DB query runs'];
    expect(validateConcept(c, 'x').points.size).toBe(0);
    c.cards[0]!.points = ['only one'];
    expect(validateConcept(c, 'x').points.get(0)?.join(' | ')).toMatch(/has 1 items, use 2 to 3/);
    c.cards[0]!.points = ['a', 'b', 'c', 'd'];
    expect(validateConcept(c, 'x').points.get(0)?.join(' | ')).toMatch(/has 4 items/);
    c.cards[0]!.points = ['a', 'x'.repeat(91)];
    const r = validateConcept(c, 'x');
    expect(r.points.get(0)?.join(' | ')).toMatch(/91 characters, the limit is 90/);
    expect(r.core).toEqual([]);
    c.cards[0]!.points = ['a', ''];
    expect(validateConcept(c, 'x').points.get(0)?.join(' | ')).toMatch(/non-empty string/);
  });

  it('checks the lab key', () => {
    const c = good();
    c.lab = { title: '', prompt: 'Do it.', hints: ['1', '2', '3', '4'] };
    const r = validateConcept(c, 'x').lab.join(' | ');
    expect(r).toMatch(/lab.title/);
    expect(r).toMatch(/hints" has 4 items, use 0 to 3/);
    c.lab = { title: 'T', prompt: 'P' };
    expect(validateConcept(c, 'x').lab).toEqual([]);
  });
});

describe('course validation', () => {
  const concepts = new Map<string, Track | null>([['a', 'swe'], ['b', 'devops'], ['broken', null]]);
  const mod = (over: Record<string, unknown> = {}) => ({ id: 'm', title: 'M', track: 'swe', lessons: ['a'], planned: ['Later'], ...over });
  const course = (modules: unknown[], over: Record<string, unknown> = {}) => ({ id: 'c', title: 'C', modules, ...over });
  // places every concept once, so a test can add one more module and expect no other error
  const full = [mod({ lessons: ['a', 'broken'] }), mod({ id: 'f', track: 'devops', lessons: ['b'] })];
  const check = (courses: unknown[]) => validateCourse({ courses }, concepts);

  it('accepts courses that place every concept once, with parts, notes and planned-only modules', () => {
    expect(check([
      course([mod({ lessons: ['a', 'broken'] }), mod({ id: 'n', track: 'devops', lessons: ['b'] })], { note: 'A quiet line.' }),
      course([mod({ id: 'p', lessons: [], part: 'One' }), mod({ id: 'q', lessons: [], part: 'One' }), mod({ id: 'r', lessons: [], part: 'Two' }), mod({ id: 's', lessons: [] })], { id: 'd' }),
    ])).toEqual([]);
  });

  it('reports unknown, duplicate, missing and mismatched lessons', () => {
    const errs = check([course([mod({ lessons: ['a', 'zzz', 'b'] }), mod({ lessons: ['a'] })])]).join(' | ');
    expect(errs).toMatch(/"zzz" is not a concept/);
    expect(errs).toMatch(/duplicate module id "m"/);
    expect(errs).toMatch(/"a" is already in module "m"/);
    expect(errs).toMatch(/"b" has track "devops", but the module has track "swe"/);
    expect(errs).toMatch(/concept "broken" is in no module/);
    expect(validateCourse({}, concepts)[0]).toMatch(/must be \{ "courses"/);
    expect(validateCourse({ modules: [mod()] }, concepts)[0]).toMatch(/must be \{ "courses"/);
  });

  it('finds an orphan concept and a lesson placed in two courses', () => {
    expect(check([course([mod({ lessons: ['a'] })])]).join(' | ')).toMatch(/concept "b" is in no module/);
    const errs = check([course([mod({ lessons: ['a', 'b'] })]), course([mod({ id: 'n', lessons: ['a'] })], { id: 'd' })]).join(' | ');
    expect(errs).toMatch(/"a" is already in module "m"/);
  });

  it('checks course fields and ids across courses', () => {
    const errs = check([course([mod({ lessons: ['a', 'b', 'broken'], track: 'swe' })], { id: 'C 1', title: '', note: ' ', extra: 1 }), course([mod({ lessons: [] })], { id: 'C 1' })]).join(' | ');
    expect(errs).toMatch(/courses\[0\] "id" must use lowercase/);
    expect(errs).toMatch(/courses\[0\] missing or empty field "title"/);
    expect(errs).toMatch(/courses\[0\] "note" must be a non-empty string/);
    expect(errs).toMatch(/courses\[0\] has an unknown field "extra"/);
    expect(errs).toMatch(/duplicate module id "m"/);
    expect(check([course([mod()], { id: 'x' }), course([mod({ id: 'n' })], { id: 'x' })]).join(' | ')).toMatch(/duplicate course id "x"/);
    expect(check([course([])]).join(' | ')).toMatch(/"modules" must be an array with at least one module/);
  });

  it('accepts a module with no lessons only when it has planned titles', () => {
    expect(check([course([mod({ lessons: ['a', 'b'] }), mod({ id: 'n', lessons: [], planned: [] })])]).join(' | ')).toMatch(/modules\[1\] has no lessons and no planned titles/);
    expect(check([course([...full, mod({ id: 'n', lessons: [], planned: ['Soon'] })])])).toEqual([]);
  });

  it('checks the data track and a module part', () => {
    expect(check([course([...full, mod({ id: 'n', track: 'data', lessons: [] })])])).toEqual([]);
    expect(check([course([mod({ lessons: ['a', 'b'], track: 'cooking', part: ' ' })])]).join(' | ')).toMatch(/unknown track "cooking"[\s\S]*"part" must be a non-empty string/);
  });

  it('keeps the modules of a part together', () => {
    const errs = check([course([mod({ lessons: ['a', 'b'], part: 'One' }), mod({ id: 'n', lessons: [], part: 'Two' }), mod({ id: 'o', lessons: [], part: 'One' })])]).join(' | ');
    expect(errs).toMatch(/modules\[2\] part "One" returns after another part/);
  });
});

describe('lab files', () => {
  const dir = (n: string) => path.join(import.meta.dirname, 'fixtures', 'labs', n);

  it('flags imports and re-exports', () => {
    expect(importProblems("import x from 'y';\nexport const a = 1;", 'a.js')).toEqual(['a.js must not import anything']);
    expect(importProblems("const m = await import('y');", 'a.js')).toEqual(['a.js must not import anything']);
    expect(importProblems("export { a } from './b.js';", 'a.js')).toEqual(['a.js must not re-export from another module']);
    expect(importProblems('// imports nothing\nexport function important() {}', 'a.js')).toEqual([]);
  });

  it('proves a good lab and returns its files', async () => {
    const p = await proveLab(dir('good'));
    expect(p.errors).toEqual([]);
    expect(p.files?.solution).toContain('return a + b');
  });

  it('fails a solution that fails a test', async () => {
    expect((await proveLab(dir('bad-solution'))).errors.join(' | ')).toMatch(/solution.js fails the test "adds two numbers": expected 5/);
  });

  it('fails a starter that already passes', async () => {
    expect((await proveLab(dir('starter-passes'))).errors).toEqual(['starter.js passes every test, so the lab has nothing to do']);
  });

  it('fails different exports', async () => {
    expect((await proveLab(dir('mismatch'))).errors.join(' | ')).toMatch(/starter.js exports \[sum\] but solution.js exports \[add\]/);
  });

  it('fails imports before running anything', async () => {
    expect((await proveLab(dir('imports'))).errors).toEqual(['starter.js must not import anything']);
  });

  it('times out an infinite loop instead of hanging', async () => {
    expect((await proveLab(dir('loop'), 800)).errors).toEqual(['starter.js did not load or run: timed out after 800 ms']);
  });

  it('reports missing files', async () => {
    expect((await proveLab(dir('nope'))).errors).toHaveLength(3);
  });
});

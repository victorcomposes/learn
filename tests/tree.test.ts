import { describe, expect, it } from 'vitest';
import type { CourseModule } from '../src/content/types.ts';
import { emptyState } from '../src/state/model.ts';
import { markLessonStep } from '../src/state/rules.ts';
import { createChoices, groupParts, startsOpen, TREE_KEY } from '../src/state/tree.ts';

const mod = (id: string, part?: string): CourseModule => ({ id, title: id, track: 'data', ...(part ? { part } : {}), lessons: [], planned: ['x'] });

describe('tree groups', () => {
  it('groups neighbouring modules by part and keeps modules without a part together', () => {
    const g = groupParts([mod('a', 'One'), mod('b', 'One'), mod('c', 'Two'), mod('d'), mod('e')]);
    expect(g.map((x) => [x.part, x.modules.map((m) => m.id)])).toEqual([['One', ['a', 'b']], ['Two', ['c']], [undefined, ['d', 'e']]]);
    expect(groupParts([])).toEqual([]);
  });

  it('starts open for the focus lesson or a started, unfinished lesson only', () => {
    let s = emptyState();
    expect(startsOpen(['a', 'b'], null, s)).toBe(false);
    expect(startsOpen(['a', 'b'], 'b', s)).toBe(true);
    expect(startsOpen([], 'b', s)).toBe(false);
    s = markLessonStep(s, 'a', 2, 4, 3);
    expect(startsOpen(['a'], null, s)).toBe(true);
    s = markLessonStep(markLessonStep(s, 'a', 3, 4, 7), 'a', 4, 4, 15);
    expect(startsOpen(['a'], null, s)).toBe(false);
  });
});

describe('tree choices', () => {
  const memory = (initial?: string) => {
    const data = new Map<string, string>(initial === undefined ? [] : [[TREE_KEY, initial]]);
    return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
  };

  it('remembers a choice, saves it and tells subscribers', () => {
    const storage = memory();
    const store = createChoices(storage);
    let calls = 0;
    const off = store.subscribe(() => { calls++; });
    store.set('course:a', false);
    store.set('course:a', false);
    expect(calls).toBe(1);
    expect(store.snapshot()).toEqual({ 'course:a': false });
    expect(createChoices(storage).snapshot()).toEqual({ 'course:a': false });
    off();
    store.set('module:m', true);
    expect(calls).toBe(1);
  });

  it('starts empty from unreadable, wrong-shaped or blocked storage and keeps only booleans', () => {
    expect(createChoices(memory('not json')).snapshot()).toEqual({});
    expect(createChoices(memory('[true]')).snapshot()).toEqual({});
    expect(createChoices(memory('{"a":true,"b":"yes","c":1}')).snapshot()).toEqual({ a: true });
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    const store = createChoices(blocked);
    store.set('a', true);
    expect(store.snapshot()).toEqual({ a: true });
    expect(createChoices(null).snapshot()).toEqual({});
  });
});

import { describe, expect, it } from 'vitest';
import { splitConcept, type BuiltConcept } from '../src/content/types.ts';

const built = (extra: Partial<BuiltConcept> = {}): BuiltConcept => ({
  id: 'x', track: 'data', title: 'X', why: 'Why.', sources: ['https://example.com'], steps: 3, stepTitles: ['a', 'b', 'c'],
  cards: [{ id: 'c1', q: 'Q', a: 'A', step: 1 }, { id: 'c2', q: 'Q2', a: 'A2', step: 2, points: ['p', 'q'] }],
  ...extra,
});

describe('splitConcept', () => {
  it('keeps only what the tree and the rules need in the index', () => {
    const { meta, body } = splitConcept(built());
    expect(meta).toEqual({ id: 'x', track: 'data', title: 'X', why: 'Why.', steps: 3, cardIds: ['c1', 'c2'] });
    expect(body).toEqual({ sources: ['https://example.com'], stepTitles: ['a', 'b', 'c'], cards: built().cards });
  });

  it('moves the cheatsheet summary and the lab title into the index, and the full text into the body', () => {
    const cheatsheet = { summary: 'S', points: ['1', '2', '3'], pitfalls: ['p'] };
    const lab = { title: 'L', prompt: 'P', hints: [], starter: 's', solution: 'o', tests: 't' };
    const { meta, body } = splitConcept(built({ cheatsheet, lab }));
    expect(meta.sheet).toEqual({ summary: 'S', points: 3, pitfalls: 1 });
    expect(meta.labTitle).toBe('L');
    expect(body.cheatsheet).toEqual(cheatsheet);
    expect(body.lab).toEqual(lab);
    expect(JSON.stringify(meta)).not.toContain('solution');
  });
});

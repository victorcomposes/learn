import { describe, expect, it } from 'vitest';
import { parseHash } from '../src/router.ts';

describe('hash router', () => {
  it('parses sections, ids and a review card', () => {
    expect(parseHash('')).toEqual({ section: 'today', id: null, sub: null });
    expect(parseHash('#/')).toEqual({ section: 'today', id: null, sub: null });
    expect(parseHash('#/learn')).toEqual({ section: 'learn', id: null, sub: null });
    expect(parseHash('#/labs/cache-hit')).toEqual({ section: 'labs', id: 'cache-hit', sub: null });
    expect(parseHash('#/review/cache-hit/c3')).toEqual({ section: 'review', id: 'cache-hit', sub: 'c3' });
  });

  it('sends anything else to not found', () => {
    for (const h of ['#/nope', '#/learn/a/b', '#/review/a/b/c', '#/labs/%E0%A4%A']) expect(parseHash(h).section).toBe('notfound');
  });
});

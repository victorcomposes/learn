import { describe, expect, it } from 'vitest';
import { afterGrade, itemLabel, newSession, sessionSummary } from '../src/state/session.ts';

const cards = ['c1', 'c2', 'c3', 'c4', 'c5'].map((cardId) => ({ conceptId: 'a', cardId }));

describe('review session', () => {
  it('numbers cards once and marks a card back after Again as a repeat', () => {
    let s = newSession(cards);
    expect(itemLabel(s.queue[0]!, s.total)).toBe('Card 1 of 5');
    s = afterGrade(s, 1); // c1 goes back three cards later
    expect(s.queue.map((q) => q.cardId)).toEqual(['c2', 'c3', 'c4', 'c1', 'c5']);
    s = afterGrade(afterGrade(afterGrade(s, 3), 3), 2);
    expect(itemLabel(s.queue[0]!, s.total)).toBe('Again, card 1');
    s = afterGrade(s, 3);
    expect(itemLabel(s.queue[0]!, s.total)).toBe('Card 5 of 5');
  });

  it('the end counts match the tally', () => {
    let s = newSession(cards);
    for (const g of [1, 3, 3, 2, 3, 3] as const) s = afterGrade(s, g);
    expect(s.queue).toEqual([]);
    expect(s.tally).toEqual({ 1: 1, 2: 1, 3: 4, 4: 0 });
    expect(sessionSummary(s)).toEqual({ cards: 5, grades: 6, repeats: 1 });
    expect(s.again).toEqual(['a']);
  });

  it('starts at a chosen card and keeps the rest in order', () => {
    const s = newSession(cards, 'a/c3');
    expect(s.queue.map((q) => q.cardId)).toEqual(['c3', 'c4', 'c5', 'c1', 'c2']);
    expect(s.queue[0]?.no).toBe(1);
    expect(newSession(cards, 'a/zzz').queue[0]?.cardId).toBe('c1');
  });

  it('an empty session stays empty', () => {
    const s = newSession([]);
    expect(afterGrade(s, 3)).toBe(s);
    expect(sessionSummary(s)).toEqual({ cards: 0, grades: 0, repeats: 0 });
  });
});

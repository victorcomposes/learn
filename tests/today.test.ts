import { describe, expect, it } from 'vitest';
import { dueHint, dueSummary } from '../src/views/Today.tsx';

describe('Today due line', () => {
  it('names only the kinds that are due', () => {
    expect(dueHint(3, 2)).toBe('Cards first, then the labs to rebuild from memory.');
    expect(dueHint(1, 1)).toBe('Cards first, then the lab to rebuild from memory.');
    expect(dueHint(3, 0)).toBe('Recall each answer before you reveal it.');
    expect(dueHint(1, 0)).toBe('Recall the answer before you reveal it.');
    expect(dueHint(0, 2)).toBe('Rebuild each lab from memory.');
    expect(dueHint(0, 1)).toBe('Rebuild the lab from memory.');
    expect(dueHint(0, 0)).toBe('');
  });

  it('counts each kind in the summary', () => {
    expect(dueSummary(0, 0)).toBe('Nothing due');
    expect(dueSummary(2, 1)).toBe('2 cards and 1 lab due');
  });
});

// One review session as pure data: the queue, the tally and the counts the screen shows.
import type { Grade } from './sm2.ts';

export interface SessionItem {
  conceptId: string;
  cardId: string;
  /** The card's 1-based place in the session, kept when it returns after Again. */
  no: number;
  /** True when the card came back after Again in this session. */
  repeat: boolean;
}

export interface Session {
  queue: SessionItem[];
  /** Distinct cards in the session. */
  total: number;
  /** Keys "conceptId/cardId" of cards finished with Hard, Good or Easy. */
  done: string[];
  tally: Record<Grade, number>;
  /** Concepts with an Again in this session. */
  again: string[];
}

/** A session over these cards. `startAt` ("conceptId/cardId") puts that card first. */
export function newSession(cards: readonly { conceptId: string; cardId: string }[], startAt?: string): Session {
  let list = [...cards];
  const i = startAt ? list.findIndex((c) => `${c.conceptId}/${c.cardId}` === startAt) : -1;
  if (i > 0) list = [...list.slice(i), ...list.slice(0, i)];
  return {
    queue: list.map((c, n) => ({ ...c, no: n + 1, repeat: false })),
    total: list.length, done: [], tally: { 1: 0, 2: 0, 3: 0, 4: 0 }, again: [],
  };
}

/** Grades the card in front. Again sends it back three cards later, marked as a repeat. */
export function afterGrade(s: Session, g: Grade): Session {
  const [head, ...rest] = s.queue;
  if (!head) return s;
  const tally = { ...s.tally, [g]: s.tally[g] + 1 };
  if (g === 1) {
    const queue = [...rest];
    queue.splice(Math.min(3, queue.length), 0, { ...head, repeat: true });
    return { ...s, queue, tally, again: s.again.includes(head.conceptId) ? s.again : [...s.again, head.conceptId] };
  }
  const key = `${head.conceptId}/${head.cardId}`;
  return { ...s, queue: rest, tally, done: s.done.includes(key) ? s.done : [...s.done, key] };
}

/** "Card 2 of 5" for a first showing, "Again, card 3" for a card back after Again. */
export function itemLabel(item: SessionItem, total: number): string {
  return item.repeat ? `Again, card ${item.no}` : `Card ${item.no} of ${total}`;
}

/** The end-screen counts. `grades` always equals the sum of the tally. */
export function sessionSummary(s: Session): { cards: number; grades: number; repeats: number } {
  const grades = s.tally[1] + s.tally[2] + s.tally[3] + s.tally[4];
  return { cards: s.done.length, grades, repeats: grades - s.done.length };
}

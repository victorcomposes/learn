import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, checkState, emptyState, parseImport } from '../src/state/model.ts';
import { BACKUP_KEY, createStore, progressCounts } from '../src/state/store.ts';

class MemStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

const validDoc = () => ({
  ...emptyState(),
  cards: { 'cache-hit/c1': { reps: 1, interval: 1, ease: 2.5, lapses: 0, due: 5 } },
  lessons: { 'cache-hit': { lastStep: 3, learned: false, seen: 7 } },
  labs: { 'cache-hit': { code: 'x', ran: true, passed: false, schedule: null, lastPassing: null, rebuilding: false, awaitingGrade: false } },
  relearn: { 'cache-hit': ['c1'] },
  reviewDays: ['2026-12-02', '2026-12-01', '2026-12-02'],
  lastLesson: 'cache-hit',
  theme: 'dark',
});

describe('progress document', () => {
  it('accepts a valid document, sorts and dedupes review days, and drops extra keys', () => {
    const r = checkState({ ...validDoc(), extra: 'x' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.reviewDays).toEqual(['2026-12-01', '2026-12-02']);
      expect('extra' in r.state).toBe(false);
    }
  });

  it('rejects files with a bad shape and says why', () => {
    const bad = (patch: Record<string, unknown>) => { const r = checkState({ ...validDoc(), ...patch }); return r.ok ? 'ok' : r.reason; };
    expect(bad({ version: 3 })).toMatch(/not an Anneal progress export/);
    expect(bad({ cards: { nokey: { reps: 1, interval: 1, ease: 2.5, lapses: 0, due: 5 } } })).toMatch(/cards/);
    expect(bad({ cards: { 'a/b': { reps: -1, interval: 1, ease: 2.5, lapses: 0, due: 5 } } })).toMatch(/cards/);
    expect(bad({ cards: { 'a/b': { reps: 1, interval: 1, ease: 1, lapses: 0, due: 5 } } })).toMatch(/cards/);
    expect(bad({ lessons: { a: { lastStep: 'x', learned: true, seen: 0 } } })).toMatch(/lessons/);
    expect(bad({ lessons: { a: { lastStep: 1, learned: 'yes' } } })).toMatch(/lessons/);
    expect(bad({ labs: { a: { code: 1 } } })).toMatch(/labs/);
    expect(bad({ relearn: { a: [1] } })).toMatch(/relearn/);
    expect(bad({ reviewDays: ['yesterday'] })).toMatch(/reviewDays/);
    expect(bad({ theme: 'pink' })).toMatch(/theme/);
  });

  it('parses an import file and refuses non-JSON and foreign files', () => {
    expect(parseImport(JSON.stringify(validDoc())).ok).toBe(true);
    expect(parseImport('{not json')).toEqual({ ok: false, reason: 'the file is not valid JSON' });
    // the previous app exported a bare card map; it is not migrated
    const old = parseImport(JSON.stringify({ 'cache-hit/c1': { reps: 1, interval: 1, ease: 2.5, lapses: 0, due: 5 } }));
    expect(old.ok).toBe(false);
  });
});

describe('the seen field', () => {
  const doc = (lessons: unknown, version = 1) => ({ ...validDoc(), version, lessons });
  const lessonsOf = (v: unknown) => { const r = checkState(v); if (!r.ok) throw new Error(r.reason); return r.state.lessons; };

  it('stays version 1, derives a missing seen from the last step and keeps Learned', () => {
    const r = checkState(doc({ a: { lastStep: 3, learned: false }, b: { lastStep: 8, learned: true }, c: { lastStep: 0, learned: false } }));
    expect(r.ok && r.state.version).toBe(1);
    expect(r.ok && r.state.lessons).toEqual({ a: { lastStep: 3, learned: false, seen: 4 }, b: { lastStep: 8, learned: true, seen: 128 }, c: { lastStep: 0, learned: false, seen: 0 } });
  });

  it('keeps a good seen', () => {
    expect(lessonsOf(doc({ a: { lastStep: 3, learned: false, seen: 7 } })).a).toEqual({ lastStep: 3, learned: false, seen: 7 });
  });

  it('repairs a bad seen and keeps the rest of the document', () => {
    for (const seen of [-1, 1.5, 2 ** 60, 1e300, Infinity, null, 'x', [], {}]) {
      const r = checkState({ ...doc({ a: { lastStep: 3, learned: true, seen }, b: { lastStep: 1, learned: false, seen: 1 } }), theme: 'light' });
      expect(r.ok, `seen ${String(seen)}`).toBe(true);
      if (r.ok) {
        expect(r.state.lessons).toEqual({ a: { lastStep: 3, learned: true, seen: 4 }, b: { lastStep: 1, learned: false, seen: 1 } });
        expect(r.state.theme).toBe('light');
        expect(Object.keys(r.state.cards)).toEqual(['cache-hit/c1']);
      }
    }
    // a last step too large for a mask has no bit to derive
    expect(lessonsOf(doc({ a: { lastStep: 60, learned: true, seen: 2 ** 60 } })).a?.seen).toBe(0);
  });

  it('still rejects a bad lastStep or learned, as version 1 code does', () => {
    expect(checkState(doc({ a: { lastStep: 'x', learned: true } })).ok).toBe(false);
    expect(checkState(doc({ a: { lastStep: 1, learned: 1 } })).ok).toBe(false);
  });

  it('reads a version 2 document like version 1, on import and from storage', () => {
    const v2 = doc({ a: { lastStep: 2, learned: false, seen: 3 }, b: { lastStep: 2, learned: true } }, 2);
    const imported = parseImport(JSON.stringify(v2));
    expect(imported.ok && imported.state.version).toBe(1);
    expect(imported.ok && imported.state.lessons).toEqual({ a: { lastStep: 2, learned: false, seen: 3 }, b: { lastStep: 2, learned: true, seen: 2 } });
    const mem = new MemStorage();
    mem.setItem(STORAGE_KEY, JSON.stringify(v2));
    const s = createStore(mem);
    expect(s.get().lessons.a).toEqual({ lastStep: 2, learned: false, seen: 3 });
    expect(mem.getItem(BACKUP_KEY)).toBeNull();
  });

  it('writes version 1 to storage', () => {
    const mem = new MemStorage();
    createStore(mem).update((s) => ({ ...s, theme: 'dark' }));
    expect(JSON.parse(mem.getItem(STORAGE_KEY) ?? '{}').version).toBe(1);
  });
});

describe('store', () => {
  it('saves to its own key and loads it back', () => {
    const mem = new MemStorage();
    const a = createStore(mem);
    a.update((s) => ({ ...s, theme: 'light' }));
    expect(JSON.parse(mem.getItem(STORAGE_KEY) ?? '{}').theme).toBe('light');
    expect(createStore(mem).get().theme).toBe('light');
    expect(a.persistent()).toBe(true);
  });

  it('backs up an unreadable document before any save, and offers it', () => {
    for (const bad of ['{"version":1,"cards":7}', '{not json']) {
      const mem = new MemStorage();
      mem.setItem(STORAGE_KEY, bad);
      const s = createStore(mem);
      expect(s.get()).toEqual(emptyState());
      expect(mem.getItem(BACKUP_KEY)).toBe(bad);
      expect(s.recovered()).toBe(bad);
      s.update((x) => ({ ...x, theme: 'dark' }));
      expect(mem.getItem(BACKUP_KEY)).toBe(bad);
      s.dismissRecovered();
      expect(s.recovered()).toBeNull();
    }
  });

  it('never overwrites an unreadable document it could not back up', () => {
    const data = new Map([[STORAGE_KEY, '{broken']]);
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { if (k === BACKUP_KEY) throw new Error('full'); data.set(k, v); } };
    const s = createStore(storage);
    s.update((x) => ({ ...x, theme: 'dark' }));
    expect(data.get(STORAGE_KEY)).toBe('{broken');
    expect(s.persistent()).toBe(false);
  });

  it('adopts a valid document from another tab without writing it back, and ignores a bad one', () => {
    const mem = new MemStorage();
    const s = createStore(mem);
    let calls = 0;
    s.subscribe(() => { calls++; });
    const newer = JSON.stringify({ ...validDoc(), theme: 'light' });
    expect(s.adopt(newer)).toBe(true);
    expect(s.get().lastLesson).toBe('cache-hit');
    expect(mem.getItem(STORAGE_KEY)).toBeNull();
    expect(calls).toBe(1);
    expect(s.adopt('{bad')).toBe(false);
    expect(s.adopt(JSON.stringify({ version: 1 }))).toBe(false);
    expect(s.adopt(null)).toBe(false);
    expect(s.get().lastLesson).toBe('cache-hit');
  });

  it('clears the unreadable-progress banner when another tab saves a valid document', () => {
    const data = new Map([[STORAGE_KEY, '{broken']]);
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { if (k === BACKUP_KEY) throw new Error('full'); data.set(k, v); } };
    const s = createStore(storage);
    expect(s.recovered()).toBe('{broken');
    expect(s.adopt('{still broken')).toBe(false);
    expect(s.recovered()).toBe('{broken');
    const valid = JSON.stringify(validDoc());
    data.set(STORAGE_KEY, valid);
    expect(s.adopt(valid)).toBe(true);
    expect(s.recovered()).toBeNull();
    // the stored document is valid now, so this tab saves again
    s.update((x) => ({ ...x, theme: 'dark' }));
    expect(JSON.parse(data.get(STORAGE_KEY) ?? '{}').theme).toBe('dark');
  });

  it('counts what an import would replace', () => {
    const r = checkState(validDoc());
    expect(r.ok && progressCounts(r.state)).toEqual({ cards: 1, lessons: 1, labs: 1 });
  });

  it('works in memory without storage, and when storage throws', () => {
    const none = createStore(null);
    none.update((s) => ({ ...s, lastLesson: 'x' }));
    expect(none.get().lastLesson).toBe('x');
    const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    const t = createStore(throwing);
    let calls = 0;
    t.subscribe(() => { calls++; });
    t.update((s) => ({ ...s, lastLesson: 'y' }));
    expect(t.get().lastLesson).toBe('y');
    expect(t.persistent()).toBe(false);
    expect(calls).toBe(1);
  });
});

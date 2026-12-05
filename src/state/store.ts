// Holds the progress document, saves it to localStorage, and works in memory when storage fails.
import { useSyncExternalStore } from 'react';
import { STORAGE_KEY, checkState, emptyState, type AppState } from './model.ts';

/** Where an unreadable stored document is copied before anything overwrites it. */
export const BACKUP_KEY = 'anneal.v1.backup';

export interface Store {
  get(): AppState;
  update(fn: (s: AppState) => AppState): void;
  replace(s: AppState): void;
  subscribe(fn: () => void): () => void;
  /** False after a read or write failed: progress then lives only in this tab. */
  persistent(): boolean;
  /** The raw text of a stored document that could not be read at start-up, or null. */
  recovered(): string | null;
  dismissRecovered(): void;
  /** Adopts a document another tab saved, when it is valid. Returns true when adopted. */
  adopt(raw: string | null): boolean;
}

type Storage2 = Pick<Storage, 'getItem' | 'setItem'>;

export function createStore(storage: Storage2 | null): Store {
  let ok = storage !== null;
  let state = emptyState();
  let recovered: string | null = null;
  // never overwrite an unreadable document that could not be backed up first
  let saveBlocked = false;
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      let parsed: ReturnType<typeof checkState> = { ok: false, reason: '' };
      try { parsed = checkState(JSON.parse(raw)); } catch { /* not JSON: handled as unreadable below */ }
      if (parsed.ok) state = parsed.state;
      else {
        recovered = raw;
        try { storage?.setItem(BACKUP_KEY, raw); } catch { saveBlocked = true; ok = false; }
      }
    }
  } catch { ok = false; }
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  const save = () => {
    if (!storage || saveBlocked) return;
    try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); ok = true; } catch { ok = false; }
  };
  const set = (next: AppState) => { if (next === state) return; state = next; save(); notify(); };
  return {
    get: () => state,
    update: (fn) => set(fn(state)),
    replace: set,
    subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    persistent: () => ok,
    recovered: () => recovered,
    dismissRecovered: () => { recovered = null; notify(); },
    adopt: (raw) => {
      if (!raw) return false;
      let parsed: ReturnType<typeof checkState>;
      try { parsed = checkState(JSON.parse(raw)); } catch { return false; }
      if (!parsed.ok) return false;
      // the other tab already saved it, so this tab only takes it over and does not write it back
      state = parsed.state;
      // the unreadable document is gone from storage now, so its banner and the write block no longer apply
      recovered = null;
      saveBlocked = false;
      notify();
      return true;
    },
  };
}

function browserStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

export const store = createStore(browserStorage());

// another tab saved newer progress: take it, so this tab cannot write stale progress over it
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === STORAGE_KEY) store.adopt(e.newValue); });
}

export function useAppState(): AppState {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** Counts shown before an import replaces progress. */
export function progressCounts(s: AppState): { cards: number; lessons: number; labs: number } {
  return { cards: Object.keys(s.cards).length, lessons: Object.keys(s.lessons).length, labs: Object.keys(s.labs).length };
}

// Which parts of the course tree the learner opened or closed. A per-browser convenience, kept outside the progress document.
import { useSyncExternalStore } from 'react';
import type { CourseModule } from '../content/types.ts';
import type { AppState } from './model.ts';

export const TREE_KEY = 'anneal.ui.tree';

/** Keys: `course:<id>`, `part:<courseId>/<name>`, `module:<id>`. A missing key means "use the default". */
export type Choices = Readonly<Record<string, boolean>>;

export interface ChoiceStore {
  snapshot(): Choices;
  set(key: string, open: boolean): void;
  subscribe(fn: () => void): () => void;
}

type Storage2 = Pick<Storage, 'getItem' | 'setItem'>;

export function createChoices(storage: Storage2 | null): ChoiceStore {
  let choices: Choices = {};
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(TREE_KEY) ?? '{}');
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      choices = Object.fromEntries(Object.entries(parsed).filter((e): e is [string, boolean] => typeof e[1] === 'boolean'));
    }
  } catch { /* unreadable or blocked: start from the defaults */ }
  const listeners = new Set<() => void>();
  return {
    snapshot: () => choices,
    set(key, open) {
      if (choices[key] === open) return;
      choices = { ...choices, [key]: open };
      try { storage?.setItem(TREE_KEY, JSON.stringify(choices)); } catch { /* storage blocked: the choice lasts for this page */ }
      listeners.forEach((l) => l());
    },
    subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}

function browserStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

export const treeChoices = createChoices(browserStorage());

export function useChoices(): Choices {
  return useSyncExternalStore(treeChoices.subscribe, treeChoices.snapshot, treeChoices.snapshot);
}

/** Consecutive modules that share a `part`, in order. Modules without a part form one group with no heading. */
export function groupParts(modules: readonly CourseModule[]): { part: string | undefined; modules: CourseModule[] }[] {
  const out: { part: string | undefined; modules: CourseModule[] }[] = [];
  for (const m of modules) {
    const last = out[out.length - 1];
    if (last && last.part === m.part) last.modules.push(m);
    else out.push({ part: m.part, modules: [m] });
  }
  return out;
}

/**
 * Whether a course or module starts open when the learner has not chosen: it holds the focus lesson
 * (the current one, or the one Start here offers), or a lesson that was started and not finished.
 */
export function startsOpen(lessonIds: readonly string[], focusId: string | null, s: AppState): boolean {
  return lessonIds.some((id) => id === focusId || (s.lessons[id] !== undefined && !s.lessons[id].learned));
}

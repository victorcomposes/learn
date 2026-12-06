import { useSyncExternalStore } from 'react';

export type Section = 'today' | 'learn' | 'review' | 'labs' | 'cheatsheets';
export type Route =
  | { section: Section; id: string | null; sub: string | null }
  | { section: 'notfound'; id: null; sub: null };

const SECTIONS: readonly Section[] = ['learn', 'review', 'labs', 'cheatsheets'];
const NOT_FOUND: Route = { section: 'notfound', id: null, sub: null };

/**
 * Routes: #/, #/<section>, #/<section>/<id>, #/review/<conceptId>/<cardId> to start a quiz at a card,
 * and #/learn/module/<moduleId> for the Learn tree opened at a module. The last gives { section: 'learn', id: null, sub: <moduleId> }.
 */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts.length === 0) return { section: 'today', id: null, sub: null };
  const [head, id, sub, extra] = parts as [string, string | undefined, string | undefined, string | undefined];
  if (extra !== undefined || !(SECTIONS as readonly string[]).includes(head)) return NOT_FOUND;
  if (sub !== undefined && head !== 'review' && !(head === 'learn' && id === 'module')) return NOT_FOUND;
  try {
    if (head === 'learn' && id === 'module') return { section: 'learn', id: null, sub: sub === undefined ? null : decodeURIComponent(sub) };
    return { section: head as Section, id: id === undefined ? null : decodeURIComponent(id), sub: sub === undefined ? null : decodeURIComponent(sub) };
  } catch { return NOT_FOUND; }
}

const subscribe = (fn: () => void) => { window.addEventListener('hashchange', fn); return () => window.removeEventListener('hashchange', fn); };
const getHash = () => location.hash;

export function useHash(): string {
  return useSyncExternalStore(subscribe, getHash, () => '');
}

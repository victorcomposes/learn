import { useEffect, useSyncExternalStore } from 'react';
import type { ThemePref } from './state/model.ts';

export type Theme = 'light' | 'dark';

const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
const subscribeMq = (fn: () => void) => { mq?.addEventListener('change', fn); return () => mq?.removeEventListener('change', fn); };
const systemDark = () => mq?.matches ?? false;

/** The theme on screen: the preference, with auto following the system. */
export function useResolvedTheme(pref: ThemePref): Theme {
  const dark = useSyncExternalStore(subscribeMq, systemDark, () => false);
  const theme: Theme = pref === 'auto' ? (dark ? 'dark' : 'light') : pref;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  return theme;
}

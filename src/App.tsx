import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { conceptById, orderedConcepts } from './content/content.ts';
import { parseHash, useHash, type Route, type Section } from './router.ts';
import { parseImport, type AppState, type ThemePref } from './state/model.ts';
import { dueCards, dueLabs } from './state/rules.ts';
import { store, useAppState } from './state/store.ts';
import { useResolvedTheme } from './theme.ts';
import { Icon, Mark, plural } from './components/bits.tsx';
import { Palette } from './search/Palette.tsx';
import { LoadBoundary } from './components/LoadBoundary.tsx';
import { ImportDialog, downloadText, exportName } from './components/ImportDialog.tsx';
import { Today, dueSummary } from './views/Today.tsx';
import { Learn } from './views/Learn.tsx';
import { Review } from './views/Review.tsx';
import { Cheatsheets } from './views/Cheatsheets.tsx';

// the lab view carries the code editor, so it loads only when a learner opens Labs
const Labs = lazy(() => import('./views/Labs.tsx').then((m) => ({ default: m.Labs })));

const NAV: { section: Section; label: string; href: string }[] = [
  { section: 'today', label: 'Today', href: '#/' },
  { section: 'learn', label: 'Learn', href: '#/learn' },
  { section: 'review', label: 'Review', href: '#/review' },
  { section: 'labs', label: 'Labs', href: '#/labs' },
  { section: 'cheatsheets', label: 'Cheatsheets', href: '#/cheatsheets' },
];

const THEMES: { value: ThemePref; label: string; icon: 'auto' | 'sun' | 'moon' }[] = [
  { value: 'auto', label: 'Match the system', icon: 'auto' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
];

function pageTitle(route: Route): string {
  const c = route.id ? conceptById.get(route.id) : undefined;
  const missing = route.section === 'notfound' || (route.id !== null && !c) || (c && route.section === 'labs' && c.labTitle === undefined) || (c && route.section === 'cheatsheets' && !c.sheet);
  if (missing) return 'Not found - Anneal';
  const name = { today: 'Today', learn: 'Learn', review: 'Review', labs: 'Labs', cheatsheets: 'Cheatsheets', notfound: 'Not found' }[route.section];
  if (c && route.section === 'labs' && c.labTitle !== undefined) return `${c.labTitle} - Anneal`;
  if (c && route.section !== 'learn') return `${name}: ${c.title} - Anneal`;
  return `${c ? c.title : name} - Anneal`;
}

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function App() {
  const state = useAppState();
  const theme = useResolvedTheme(state.theme);
  const hash = useHash();
  const route = parseHash(hash);
  const [palette, setPalette] = useState(false);
  const [notice, setNotice] = useState('');
  const [incoming, setIncoming] = useState<{ state: AppState; file: string } | null>(null);
  // the due badge reads the clock: refresh it each minute and when the page is shown again
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const onVis = () => { if (document.visibilityState === 'visible') tick(); };
    const iv = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  const fileRef = useRef<HTMLInputElement>(null);
  const importBtn = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const due = { cards: dueCards(orderedConcepts, state, now).length, labs: dueLabs(orderedConcepts, state, now).length };
  const dueCount = due.cards + due.labs;

  useEffect(() => {
    document.title = pageTitle(route);
    window.scrollTo(0, 0);
    // move focus to the new page's heading, except on first load, so screen readers hear the change
    if (first.current) { first.current = false; return; }
    const h = mainRef.current?.querySelector<HTMLElement>('h1[tabindex="-1"]');
    h?.focus({ preventScroll: true });
  }, [hash]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); }
      else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) { e.preventDefault(); setPalette(true); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const exportProgress = () => {
    downloadText(JSON.stringify(store.get(), null, 2), exportName());
    setNotice('Exported your progress as a JSON file.');
  };
  const importProgress = async (file: File) => {
    const r = parseImport(await file.text());
    if (!r.ok) { setNotice(`Import failed: ${r.reason}. Nothing changed.`); return; }
    setIncoming({ state: r.state, file: file.name });
  };
  const confirmImport = () => {
    if (!incoming) return;
    const s = incoming.state;
    store.replace(s);
    setIncoming(null);
    setNotice(`Imported progress: ${plural(Object.keys(s.cards).length, 'card')}, ${plural(Object.keys(s.lessons).length, 'lesson')}, ${plural(Object.keys(s.labs).length, 'lab')}.`);
  };
  const recovered = store.recovered();

  const locked = route.section === 'learn';
  let view;
  switch (route.section) {
    case 'today': view = <Today state={state} />; break;
    case 'learn': view = <Learn id={route.id} module={route.sub} state={state} theme={theme} openSearch={() => setPalette(true)} />; break;
    case 'review': view = <Review key={hash} conceptId={route.id} cardId={route.sub} state={state} theme={theme} />; break;
    case 'labs': view = <LoadBoundary key={hash}><Suspense fallback={<div className="page"><p className="muted" role="status">Loading the lab</p></div>}><Labs id={route.id} state={state} /></Suspense></LoadBoundary>; break;
    case 'cheatsheets': view = <Cheatsheets id={route.id} />; break;
    default: view = <div className="page narrow"><h1 tabIndex={-1} className="page-title">Page not found</h1><p>This address does not match a page. <a href="#/">Go to Today</a>.</p></div>;
  }

  return (
    <div className={`app${locked ? ' locked' : ''}`}>
      <a className="skip" href="#main" onClick={(e) => {
        e.preventDefault();
        // on a lesson page the content is the lesson itself
        (mainRef.current?.querySelector<HTMLElement>('[data-skip-target]') ?? mainRef.current)?.focus();
      }}>Skip to content</a>
      <header className="topbar">
        <div className="tb-row">
          <a className="brand" href="#/" aria-label="Anneal, go to Today">
            <Mark />
            <span className="brand-name">Anneal</span>
            <span className="brand-tag">Learn it. Build it. Keep it.</span>
          </a>
          <nav className="nav" aria-label="Sections">
            {NAV.map((n) => (
              <a key={n.section} href={n.href} className="nav-link" aria-current={route.section === n.section ? 'page' : undefined}>
                {n.label}
                {n.section === 'review' && dueCount > 0 ? <span className="badge" aria-label={dueSummary(due.cards, due.labs)}>{dueCount}</span> : null}
              </a>
            ))}
          </nav>
          <div className="tb-tools">
            <button type="button" className="search-btn" onClick={() => setPalette(true)} aria-label="Search (Ctrl+K)">
              <Icon name="search" size={17} /><span className="sb-text">Search</span><kbd>Ctrl K</kbd>
            </button>
            <div className="seg theme-seg" role="group" aria-label="Theme">
              {THEMES.map((t) => (
                <button key={t.value} type="button" aria-pressed={state.theme === t.value} aria-label={t.label} title={t.label}
                  onClick={() => store.update((s) => ({ ...s, theme: t.value }))}>
                  <Icon name={t.icon} size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>
      {recovered ? (
        <div className="recover" role="alert">
          <p><b>Your saved progress could not be read.</b> A copy is kept in this browser. Download it before you go on, so nothing is lost.</p>
          <div className="row-actions">
            <button type="button" className="btn small" onClick={() => downloadText(recovered, 'anneal-progress-unreadable.json')}>Download the copy</button>
            <button type="button" className="btn small ghost" onClick={() => store.dismissRecovered()}>Dismiss</button>
          </div>
        </div>
      ) : null}
      <main id="main" ref={mainRef} tabIndex={-1} className="main">{view}</main>
      {locked ? null : (
        <footer className="footer">
          <div className="ft-inner">
            <div className="ft-data">
              <button type="button" className="btn small" onClick={exportProgress}>Export progress</button>
              <button ref={importBtn} type="button" className="btn small" onClick={() => fileRef.current?.click()}>Import progress</button>
              <input ref={fileRef} type="file" name="progress-file" accept="application/json,.json" hidden aria-label="Progress file to import"
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importProgress(f); }} />
              <p className="muted small">
                {store.persistent() ? 'Progress lives in this browser only. Export it to keep a copy or move it.' : 'This browser blocks storage, so progress lasts only until you close the tab. Export it to keep it.'}
              </p>
            </div>
            <p className="ft-notice small" role="status" aria-live="polite">{notice}</p>
          </div>
        </footer>
      )}
      <Palette open={palette} onClose={() => setPalette(false)} />
      <ImportDialog incoming={incoming} current={state} opener={importBtn} onCancel={() => { setIncoming(null); setNotice('Import cancelled. Nothing changed.'); }}
        onConfirm={confirmImport} onDownloadCurrent={exportProgress} />
    </div>
  );
}

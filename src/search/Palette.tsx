import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { KIND_NAMES, search, type SearchEntry } from './searchIndex.ts';
import { Icon } from '../components/bits.tsx';
import { parseHash } from '../router.ts';
import { revealModule } from '../views/Learn.tsx';

// the index holds the text of every lesson, so it loads when search first opens and not with the page
let loading: Promise<SearchEntry[]> | null = null;
const loadIndex = (): Promise<SearchEntry[]> => {
  loading ??= import('../generated/search.json').then((m) => m.default as SearchEntry[]);
  loading.catch(() => { loading = null; });
  return loading;
};

/** A modal search over lessons, cards, cheatsheets and labs. Focus returns to where it was on close. */
export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const returnTo = useRef<Element | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<SearchEntry[] | 'loading' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [wanted, setWanted] = useState(false);
  useEffect(() => { if (open) setWanted(true); }, [open]);
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    setIndex('loading');
    loadIndex().then((i) => { if (live) setIndex(i); }, () => { if (live) setIndex('error'); });
    return () => { live = false; };
  }, [wanted, attempt]);
  const hits = useMemo(() => (Array.isArray(index) ? search(index, query, 10) : []), [index, query]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement;
      setQuery(''); setActive(0);
      d.showModal();
      input.current?.focus();
    } else if (!open && d.open) d.close();
    if (!open && returnTo.current instanceof HTMLElement) { returnTo.current.focus(); returnTo.current = null; }
  }, [open]);

  const go = (hit: SearchEntry) => {
    onClose();
    if (location.hash !== hit.href) { location.hash = hit.href; return; }
    // same address: no hashchange runs the page's own scroll and focus step, so run it here, after the dialog hands focus back
    const sub = hit.kind === 'planned' ? parseHash(hit.href).sub : null;
    setTimeout(() => {
      if (sub) { revealModule(sub); return; }
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('main h1[tabindex="-1"]')?.focus({ preventScroll: true });
    }, 0);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (hits.length ? (a + 1) % hits.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (hits.length ? (a - 1 + hits.length) % hits.length : 0)); }
    else if (e.key === 'Enter') { const h = hits[active]; if (h) { e.preventDefault(); go(h); } }
    // the input is the only tab stop, so Tab stays inside the dialog (unless Try again is showing)
    else if (e.key === 'Tab' && index !== 'error') { e.preventDefault(); input.current?.focus(); }
  };

  return (
    <dialog ref={dialog} className="palette" aria-label="Search" onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }}>
      <div className="pal-box" onKeyDown={onKey}>
        <div className="pal-input">
          <Icon name="search" />
          <input
            ref={input}
            id="search-input"
            name="q"
            type="text"
            role="combobox"
            aria-label="Search lessons, cards, cheatsheets and labs"
            aria-expanded={hits.length > 0}
            aria-controls="pal-list"
            aria-autocomplete="list"
            aria-activedescendant={hits[active] ? `pal-${active}` : undefined}
            placeholder="Search lessons, cards, cheatsheets, labs"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        <ul id="pal-list" role="listbox" aria-label="Results" className="pal-list">
          {hits.map((h, i) => (
            <li
              key={h.id}
              id={`pal-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : undefined}
              onMouseMove={() => setActive(i)}
              onClick={() => go(h)}
            >
              <span className={`pal-kind k-${h.kind}`}>{KIND_NAMES[h.kind]}</span>
              <span className="pal-text"><span className="pal-title">{h.title.replace(/[`*]/g, '')}</span><span className="pal-ctx">{h.course ? <b>{h.course}</b> : null}{h.course ? ' · ' : ''}{h.context}</span></span>
            </li>
          ))}
        </ul>
        {index === 'error' ? (
          <p className="pal-empty" role="alert">Search could not load. <button type="button" className="btn small" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>
        ) : index === 'loading' && wanted ? <p className="pal-empty" role="status">Loading search</p> : null}
        {Array.isArray(index) && query.trim() && hits.length === 0 ? <p className="pal-empty">Nothing matches “{query.trim()}”.</p> : null}
        {Array.isArray(index) && !query.trim() ? <p className="pal-empty">Type to search. Arrow keys move, Enter opens.</p> : null}
        <p className="sr-only" aria-live="polite">{query.trim() ? `${hits.length} results` : ''}</p>
      </div>
    </dialog>
  );
}

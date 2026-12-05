import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { content, courseOf } from '../content/content.ts';
import { buildIndex, KIND_NAMES, search } from './searchIndex.ts';
import { Icon } from '../components/bits.tsx';

const index = buildIndex(content.concepts, new Map(content.concepts.flatMap((c) => { const t = courseOf.get(c.id)?.title; return t ? [[c.id, t] as const] : []; })));

/** A modal search over lessons, cards, cheatsheets and labs. Focus returns to where it was on close. */
export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const returnTo = useRef<Element | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const hits = useMemo(() => search(index, query, 10), [query]);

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

  const go = (href: string) => { onClose(); location.hash = href; };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (hits.length ? (a + 1) % hits.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (hits.length ? (a - 1 + hits.length) % hits.length : 0)); }
    else if (e.key === 'Enter') { const h = hits[active]; if (h) { e.preventDefault(); go(h.href); } }
    // the input is the only tab stop, so Tab stays inside the dialog
    else if (e.key === 'Tab') { e.preventDefault(); input.current?.focus(); }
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
              onClick={() => go(h.href)}
            >
              <span className={`pal-kind k-${h.kind}`}>{KIND_NAMES[h.kind]}</span>
              <span className="pal-text"><span className="pal-title">{h.title.replace(/[`*]/g, '')}</span><span className="pal-ctx">{h.course ? <b>{h.course}</b> : null}{h.course ? ' · ' : ''}{h.context}</span></span>
            </li>
          ))}
        </ul>
        {query.trim() && hits.length === 0 ? <p className="pal-empty">Nothing matches “{query.trim()}”.</p> : null}
        {!query.trim() ? <p className="pal-empty">Type to search. Arrow keys move, Enter opens.</p> : null}
        <p className="sr-only" aria-live="polite">{query.trim() ? `${hits.length} results` : ''}</p>
      </div>
    </dialog>
  );
}

import type { ReactNode } from 'react';
import { parseInline, parseParagraphs, type Span } from '../content/inline.ts';
import { TRACK_NAMES, type Track } from '../content/types.ts';
import type { LessonStatus, LabStatus } from '../state/rules.ts';
import { LAB_STATUS_NAMES, STATUS_NAMES } from '../state/rules.ts';

function spans(list: Span[]): ReactNode[] {
  return list.map((s, i) => (s.kind === 'code' ? <code key={i}>{s.text}</code> : s.kind === 'bold' ? <b key={i}>{s.text}</b> : s.text));
}

/** One line of content text with `code` and **bold**. */
export function Inline({ text }: { text: string }) {
  return <>{spans(parseInline(text))}</>;
}

/** Content text in paragraphs. */
export function Prose({ text, className }: { text: string; className?: string }) {
  return <div className={className}>{parseParagraphs(text).map((p, i) => <p key={i}>{spans(p)}</p>)}</div>;
}

export function StatusPill({ status }: { status: LessonStatus }) {
  return <span className={`pill st-${status}`}>{STATUS_NAMES[status]}</span>;
}

/** A lab's state. A lab given up on reads "Due tomorrow" or "Due Dec 9", never Done. */
export function LabPill({ status, due }: { status: LabStatus; due?: number | null }) {
  return <span className={`pill lab-${status}`}>{status === 'again' && due ? `Due ${dateLabel(due)}` : LAB_STATUS_NAMES[status]}</span>;
}

const PATHS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  auto: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17A8.5 8.5 0 0 0 12 3.5z" fill="currentColor" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  print: <><path d="M7 9V3.5h10V9" /><rect x="3.5" y="9" width="17" height="8" rx="2" /><path d="M7 14.5h10v6H7z" /></>,
  replay: <><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

/** The Anneal mark: three heat waves whose gaps widen, as spaced reviews do. */
export function Mark() {
  return (
    <svg className="mark" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
      <rect className="mark-plate" x="1.5" y="1.5" width="27" height="25" rx="7" />
      <path className="mark-wave" d="M6 19c1.5-7 3-7 4.5 0M12.5 19c1.6-9 3.4-9 5 0M20.5 19c1.6-11 3.4-11 5 0" />
      <path className="mark-base" d="M5 21.5h21" />
    </svg>
  );
}

/** A track name with its colour dot. */
export function TrackLabel({ track }: { track: Track }) {
  return <span className="eyebrow track-label"><span className={`track-dot t-${track}`} aria-hidden="true" />{TRACK_NAMES[track]}</span>;
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function dateLabel(ms: number, now = Date.now()): string {
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((day(ms) - day(now)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** The page shown while a lesson's text loads, and when the load fails. */
export function LoadState({ load, what, title }: { load: { status: 'loading' } | { status: 'error'; retry: () => void } | { status: 'ready' }; what: string; title?: string }) {
  if (load.status === 'error') {
    return (
      <div className="page narrow" role="alert">
        <h1 tabIndex={-1} className="page-title">Could not load {what}</h1>
        <p>{title ? `${title} did not load. ` : ''}Check your connection, then try again.</p>
        <div className="row-actions"><button type="button" className="btn primary" onClick={load.retry}>Try again</button></div>
      </div>
    );
  }
  return (
    <div className="page narrow">
      <h1 tabIndex={-1} className="page-title">{title ?? 'Loading'}</h1>
      <p className="muted" role="status">Loading {what}</p>
    </div>
  );
}

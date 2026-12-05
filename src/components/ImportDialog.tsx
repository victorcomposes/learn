import { useRef, type RefObject } from 'react';
import type { AppState } from '../state/model.ts';
import { progressCounts } from '../state/store.ts';
import { plural } from './bits.tsx';
import { useDialog } from './useDialog.ts';

/** Saves text as a file through a temporary link. */
export function downloadText(text: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const exportName = () => `anneal-progress-${new Date().toISOString().slice(0, 10)}.json`;

const summary = (s: AppState) => {
  const c = progressCounts(s);
  return `${plural(c.cards, 'card')}, ${plural(c.lessons, 'lesson')}, ${plural(c.labs, 'lab')}`;
};

interface Props {
  incoming: { state: AppState; file: string } | null;
  current: AppState;
  onCancel: () => void;
  onConfirm: () => void;
  onDownloadCurrent: () => void;
  opener: RefObject<HTMLButtonElement | null>;
}

/** Asks before an import replaces progress, says what changes, and offers a copy of the current progress first. */
export function ImportDialog({ incoming, current, onCancel, onConfirm, onDownloadCurrent, opener }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useDialog(ref, incoming !== null, opener);
  return (
    <dialog ref={ref} className="confirm-dialog" aria-labelledby="imp-h" aria-describedby="imp-d" onClose={() => { if (incoming) onCancel(); }}>
      {incoming ? (
        <div className="cd-body">
          <h2 id="imp-h">Replace your progress?</h2>
          <p id="imp-d">The file replaces all progress in this browser. This cannot be undone.</p>
          <dl className="cd-compare">
            <div><dt>Now in this browser</dt><dd>{summary(current)}</dd></div>
            <div><dt>In {incoming.file}</dt><dd>{summary(incoming.state)}</dd></div>
          </dl>
          <div className="row-actions">
            <button type="button" className="btn" onClick={onDownloadCurrent}>Download current progress first</button>
          </div>
          <div className="row-actions cd-actions">
            <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
            <button type="button" className="btn danger" onClick={onConfirm}>Replace progress</button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

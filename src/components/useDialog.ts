import { useEffect, useRef, type RefObject } from 'react';

/**
 * Opens and closes a native modal dialog with `open`, and returns focus to the element
 * that had it before, even when the opener lost focus while the dialog was up.
 */
export function useDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean, opener?: RefObject<HTMLElement | null>) {
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = opener?.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      d.showModal();
    } else if (!open && d.open) d.close();
    if (!open && returnTo.current) { returnTo.current.focus(); returnTo.current = null; }
  }, [open, ref, opener]);
}

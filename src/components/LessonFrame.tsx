import { useEffect, useRef, useState } from 'react';
import { lessonUrl } from '../content/content.ts';
import type { Theme } from '../theme.ts';

interface Props {
  conceptId: string;
  title: string;
  theme: Theme;
  /** Extra engine query parameters, such as step and autoplay. Read once per lesson. */
  params?: Record<string, string>;
  onStep?: (step: number, total: number) => void;
  onSearchKey?: () => void;
  /** Escape pressed while focus is inside the lesson, for a host dialog to close. */
  onEscape?: () => void;
  /** Marks the frame as where Skip to content lands. */
  skipTarget?: boolean;
  className?: string;
}

/**
 * A lesson page built by the animated-diagram engine, in embed mode: the page hides its own theme
 * control, takes the shell's theme by postMessage, and posts { step, total } on each step change.
 */
export function LessonFrame({ conceptId, title, theme, params, onStep, onSearchKey, onEscape, skipTarget, className }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const handlers = useRef({ onStep, onSearchKey, onEscape });
  handlers.current = { onStep, onSearchKey, onEscape };
  // the src keeps the theme the frame started with; later changes go by message, so the lesson never reloads
  const [src] = useState(() => lessonUrl(conceptId, { theme, ...params }));

  useEffect(() => {
    ref.current?.contentWindow?.postMessage({ type: 'ad:theme', theme }, location.origin);
  }, [theme]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== location.origin) return;
      const d: unknown = e.data;
      if (typeof d !== 'object' || d === null) return;
      const m = d as { type?: unknown; step?: unknown; total?: unknown };
      if (m.type === 'ad:step' && typeof m.step === 'number' && typeof m.total === 'number') handlers.current.onStep?.(m.step, m.total);
      else if (m.type === 'ad:key') handlers.current.onSearchKey?.();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <iframe
      ref={ref}
      className={className ?? 'lesson-frame'}
      title={`Lesson: ${title}`}
      data-skip-target={skipTarget ? '' : undefined}
      src={src}
      onLoad={() => {
        const win = ref.current?.contentWindow;
        win?.postMessage({ type: 'ad:theme', theme: themeRef.current }, location.origin);
        // the lesson is same-origin, so a host dialog can still close on Escape while focus is inside it
        try { win?.addEventListener('keydown', (e) => { if (e.key === 'Escape') handlers.current.onEscape?.(); }); } catch { /* not same-origin: Escape works outside the frame only */ }
      }}
    />
  );
}

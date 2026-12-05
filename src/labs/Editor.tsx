import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { highlightTree, tagHighlighter, tags as t } from '@lezer/highlight';

export interface EditorHandle {
  /** Replaces the text as one undoable change, so Ctrl+Z brings the old code back. */
  replace(text: string): void;
  getText(): string;
  /** Puts the cursor at the start of a 1-based line, scrolls it into view and focuses the editor. */
  goToLine(line: number): void;
}

// Colours come from CSS tokens, so the editor follows the light and dark themes with no rebuild.
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], color: 'var(--syn-keyword)', fontWeight: '600' },
  { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--syn-string)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--syn-number)' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: 'var(--syn-comment)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: 'var(--syn-fn)' },
  { tag: [t.propertyName], color: 'var(--syn-prop)' },
  { tag: [t.typeName, t.className], color: 'var(--syn-type)' },
]);

const theme = EditorView.theme({
  '&': { color: 'var(--text)', backgroundColor: 'var(--code-bg)', fontSize: '13.5px', height: '100%' },
  '.cm-scroller': { fontFamily: 'var(--f-mono)', lineHeight: '1.6' },
  '.cm-content': { caretColor: 'var(--head)', padding: '10px 0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--head)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-gutters': { backgroundColor: 'var(--code-bg)', color: 'var(--muted)', border: 'none', borderRight: '1px solid var(--edge-2)' },
  '.cm-activeLine': { backgroundColor: 'var(--code-line)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--code-line)', color: 'var(--head)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: 'var(--code-sel) !important' },
  '.cm-matchingBracket': { backgroundColor: 'var(--code-sel)', outline: '1px solid var(--edge)' },
  '.cm-tooltip': { backgroundColor: 'var(--panel)', border: '1.5px solid var(--ink)', borderRadius: '8px' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--accent-soft)', color: 'var(--head)' },
  '.cm-panels': { backgroundColor: 'var(--panel-2)', color: 'var(--text)' },
  '.cm-foldPlaceholder': { backgroundColor: 'var(--panel-2)', border: '1px solid var(--edge)', color: 'var(--muted)' },
});

interface Props {
  initial: string;
  label: string;
  onChange?: (text: string) => void;
  handle?: Ref<EditorHandle>;
}

export function Editor({ initial, label, onChange, handle }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          javascript(),
          EditorView.lineWrapping,
          syntaxHighlighting(highlight),
          theme,
          EditorView.contentAttributes.of({ 'aria-label': label }),
          EditorView.updateListener.of((u) => { if (u.docChanged) changeRef.current?.(u.state.doc.toString()); }),
        ],
      }),
    });
    view.current = v;
    // wrapped lines change height when the web font arrives late; measure again so line numbers stay aligned
    const remeasure = () => v.requestMeasure();
    document.fonts?.ready.then(remeasure).catch(() => undefined);
    document.fonts?.addEventListener('loadingdone', remeasure);
    // an editor created below the fold, like the solution view, keeps estimated line heights until measured
    // again: measure when it scrolls into view and whenever its box changes
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) remeasure(); });
    const ro = new ResizeObserver(remeasure);
    io.observe(v.dom);
    ro.observe(v.dom);
    return () => { io.disconnect(); ro.disconnect(); document.fonts?.removeEventListener('loadingdone', remeasure); v.destroy(); view.current = null; };
    // the editor is created once; later text changes go through the handle
  }, []);

  useImperativeHandle(handle, () => ({
    replace(text: string) {
      const v = view.current;
      if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text } });
    },
    getText: () => view.current?.state.doc.toString() ?? initial,
    goToLine(line: number) {
      const v = view.current;
      if (!v) return;
      const l = v.state.doc.line(Math.min(Math.max(1, line), v.state.doc.lines));
      v.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) });
      v.focus();
    },
  }), [initial]);

  return <div className="editor" ref={host} />;
}

/**
 * Read-only code with the editor's colours and a line number in each row. It is static HTML, so a wrapped
 * line can never drift from its number the way a measured editor gutter can.
 */
// the same token groups as the editor's highlight style, as plain classes styled in styles.css
const staticHighlight = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], class: 'tk-keyword' },
  { tag: [t.string, t.special(t.string), t.regexp], class: 'tk-string' },
  { tag: [t.number, t.bool, t.null, t.atom], class: 'tk-number' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], class: 'tk-comment' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], class: 'tk-fn' },
  { tag: [t.propertyName], class: 'tk-prop' },
  { tag: [t.typeName, t.className], class: 'tk-type' },
]);

export function CodeView({ code, label }: { code: string; label: string }) {
  const lines: { text: string; cls: string | null }[][] = [[]];
  let pos = 0;
  const push = (to: number, cls: string | null) => {
    code.slice(pos, to).split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ text: part, cls });
    });
    pos = to;
  };
  highlightTree(javascriptLanguage.parser.parse(code), staticHighlight, (from, to, classes) => { push(from, null); push(to, classes); });
  push(code.length, null);
  while (lines.length > 1 && lines[lines.length - 1]!.length === 0) lines.pop();
  return (
    <div className="code-view" role="region" aria-label={label} tabIndex={0}>
      <ol>{lines.map((ln, i) => <li key={i}><code>{ln.length ? ln.map((tok, j) => (tok.cls ? <span key={j} className={tok.cls}>{tok.text}</span> : tok.text)) : '​'}</code></li>)}</ol>
    </div>
  );
}

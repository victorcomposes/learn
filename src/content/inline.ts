// Parses the content's inline text: paragraphs split by a blank line, `code` and **bold**. Nothing else.
// The result is plain data that React renders as text nodes, so no input can inject HTML.
export interface Span { kind: 'text' | 'code' | 'bold'; text: string }

export function parseInline(text: string): Span[] {
  const spans: Span[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) spans.push({ kind: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) spans.push({ kind: 'code', text: m[1] });
    else spans.push({ kind: 'bold', text: m[2] ?? '' });
    last = m.index + m[0].length;
  }
  if (last < text.length) spans.push({ kind: 'text', text: text.slice(last) });
  return spans;
}

export function parseParagraphs(text: string): Span[][] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => parseInline(p.replace(/\s*\n\s*/g, ' ')));
}

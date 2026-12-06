import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { content, loadConcept, useConcepts } from '../src/content/content.ts';

const id = content.concepts[0]!.id;
const Probe = () => createElement('p', null, useConcepts([id]).status);
const Empty = () => createElement('p', null, useConcepts([]).status);

describe('useConcepts', () => {
  // renderToString runs only the first pass, with no effects: it shows what a lesson page paints first
  it('paints loading on the first pass until the lesson has loaded, then ready on the first pass', async () => {
    expect(renderToString(createElement(Probe))).toContain('loading');
    await loadConcept(id);
    expect(renderToString(createElement(Probe))).toContain('ready');
  });

  it('is ready at once for an empty list', () => {
    expect(renderToString(createElement(Empty))).toContain('ready');
  });
});

import { describe, expect, it } from 'vitest';
import type { BuiltConcept, Course } from '../src/content/types.ts';
import { buildIndex, search } from '../src/search/searchIndex.ts';
import { parseInline, parseParagraphs } from '../src/content/inline.ts';

const concepts: BuiltConcept[] = [
  {
    id: 'cache-hit', track: 'swe', title: 'Cache hit', why: 'Skips the slow database read.', sources: [], steps: 2, stepTitles: ['Look in the cache', 'Fill'],
    cards: [{ id: 'c1', q: 'What does a cache miss cost?', a: 'A DB query of about 48 ms', step: 1 }],
    cheatsheet: { summary: 'A hit skips the `database`.', points: ['TTL bounds staleness', 'b', 'c'], pitfalls: ['Thundering herd'] },
    lab: { title: 'Build a read-through cache', prompt: 'Write `getOrLoad` with a TTL.', hints: [], starter: '', solution: '', tests: '' },
  },
  {
    id: 'oauth-pkce', track: 'security', title: 'OAuth code flow with PKCE', why: 'Stops code interception.', sources: [], steps: 1, stepTitles: ['Start'],
    cards: [{ id: 'c1', q: 'Why does plain fail?', a: 'x', step: 1 }],
  },
];

const courses: Course[] = [{
  id: 'patterns', title: 'Patterns',
  modules: [
    { id: 'caching', title: 'Caching and speed', track: 'swe', lessons: ['cache-hit'], planned: ['Cache invalidation'] },
    { id: 'replication', title: 'Replication', track: 'data', lessons: [], planned: ['Quorum reads and writes', 'Failover and split brain'] },
  ],
}];

describe('search index', () => {
  const index = buildIndex(concepts, courses);

  it('indexes lessons, cards, cheatsheets and labs with links', () => {
    expect(index.filter((e) => e.kind !== 'planned').map((e) => e.id)).toEqual(['lesson:cache-hit', 'card:cache-hit/c1', 'sheet:cache-hit', 'lab:cache-hit', 'lesson:oauth-pkce', 'card:oauth-pkce/c1']);
    expect(index.find((e) => e.kind === 'lab')?.href).toBe('#/labs/cache-hit');
    expect(index.find((e) => e.kind === 'card')?.href).toBe('#/review/cache-hit/c1');
  });

  it('indexes planned lesson titles as results that open the Learn tree at their module (B10)', () => {
    const hit = search(index, 'quorum')[0];
    expect(hit).toMatchObject({ kind: 'planned', title: 'Quorum reads and writes', course: 'Patterns', context: 'Replication', href: '#/learn/module/replication' });
    expect(search(index, 'invalidation').map((e) => e.id)).toEqual(['planned:caching/0']);
    expect(search(index, 'quorum').filter((e) => e.kind !== 'planned')).toEqual([]);
  });

  it('carries the course title of each entry, empty when unknown', () => {
    expect(index.filter((e) => e.id.includes('cache-hit')).map((e) => e.course)).toEqual(['Patterns', 'Patterns', 'Patterns', 'Patterns']);
    expect(index.filter((e) => e.id.includes('oauth-pkce')).map((e) => e.course)).toEqual(['', '']);
  });

  it('needs every word, ignores case and markup, and ranks title hits first', () => {
    expect(search(index, 'CACHE')[0]?.id).toBe('lesson:cache-hit');
    expect(search(index, 'thundering herd').map((e) => e.id)).toEqual(['sheet:cache-hit']);
    expect(search(index, 'cache pkce')).toEqual([]);
    expect(search(index, 'plain').map((e) => e.kind)).toEqual(['card']);
    expect(search(index, 'read-through').map((e) => e.kind)).toEqual(['lab']);
    expect(search(index, '   ')).toEqual([]);
    // words split on whitespace, in any order: a split on the letter s would keep 'hit cache' as one word and find nothing
    expect(search(index, 'hit cache')[0]?.id).toBe('lesson:cache-hit');
    expect(search(index, 'slow\t  database').map((e) => e.id)).toEqual(['lesson:cache-hit']);
  });

  it('finds a lab by its prompt and a card by its answer', () => {
    expect(search(index, 'getorload').map((e) => e.id)).toEqual(['lab:cache-hit']);
    expect(search(index, '48 ms').map((e) => e.id)).toEqual(['card:cache-hit/c1']);
  });

  it('limits the result count', () => {
    expect(search(index, 'c', 2)).toHaveLength(2);
  });
});

describe('inline text', () => {
  it('splits code and bold and keeps HTML as plain text', () => {
    expect(parseInline('Use `S256` **always** <script>x</script>')).toEqual([
      { kind: 'text', text: 'Use ' }, { kind: 'code', text: 'S256' }, { kind: 'text', text: ' ' }, { kind: 'bold', text: 'always' }, { kind: 'text', text: ' <script>x</script>' },
    ]);
    expect(parseInline('a ** b')).toEqual([{ kind: 'text', text: 'a ** b' }]);
  });

  it('splits paragraphs on blank lines', () => {
    expect(parseParagraphs('one\ntwo\n\n  \n**three**')).toEqual([[{ kind: 'text', text: 'one two' }], [{ kind: 'bold', text: 'three' }]]);
  });
});

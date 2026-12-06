import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentSourceHash, generatedHash } from '../scripts/contentHash.ts';
import { splitConcept, type BuiltConcept, type ConceptBody, type Content } from '../src/content/types.ts';
import { buildIndex } from '../src/search/searchIndex.ts';

const root = path.resolve(import.meta.dirname, '..');
const generated = path.join(root, 'src', 'generated');
const readJson = <T>(...parts: string[]): T => JSON.parse(fs.readFileSync(path.join(generated, ...parts), 'utf8')) as T;
const rebuild = 'run npm run build:content';

describe('generated content', () => {
  const content = readJson<Content & { generatedHash?: string }>('content.json');

  it(`was built from the current concepts, labs and course.json (${rebuild} if this fails)`, () => {
    expect(content.sourceHash, `src/generated/content.json is older than its sources: ${rebuild}`).toBe(contentSourceHash(root));
  });

  it(`has one chunk per concept and no other chunk (${rebuild} if this fails)`, () => {
    const files = fs.readdirSync(path.join(generated, 'concepts')).sort();
    expect(files).toEqual(content.concepts.map((c) => `${c.id}.json`).sort());
  });

  it('has chunks that agree with the index', () => {
    for (const meta of content.concepts) {
      const body = readJson<ConceptBody>('concepts', `${meta.id}.json`);
      // splitConcept derives card ids, the cheatsheet summary and the lab title: all must match the index entry
      const again = splitConcept({ id: meta.id, track: meta.track, title: meta.title, why: meta.why, steps: meta.steps, ...body });
      expect(again.meta, `src/generated/concepts/${meta.id}.json disagrees with the index: ${rebuild}`).toEqual(meta);
      expect(Boolean(body.cheatsheet), `${meta.id} cheatsheet`).toBe(meta.sheet !== undefined);
      expect(Boolean(body.lab), `${meta.id} lab`).toBe(meta.labTitle !== undefined);
      expect(body.cards.map((c) => c.id), `${meta.id} card ids`).toEqual(meta.cardIds);
    }
  });

  it('has a search index that the index builder reproduces', () => {
    const built: BuiltConcept[] = content.concepts.map((meta) => ({ id: meta.id, track: meta.track, title: meta.title, why: meta.why, steps: meta.steps, ...readJson<ConceptBody>('concepts', `${meta.id}.json`) }));
    expect(readJson('search.json'), `src/generated/search.json is stale: ${rebuild}`).toEqual(JSON.parse(JSON.stringify(buildIndex(built, content.courses))));
  });

  it(`has chunks and a search index that were not edited by hand (${rebuild} if this fails)`, () => {
    expect(content.generatedHash, `a file under src/generated differs from what the build wrote: ${rebuild}`).toBe(generatedHash(root));
  });

  it('gives the same hash for CRLF and LF line endings', () => {
    const tmp = fs.mkdtempSync(path.join(fs.realpathSync(import.meta.dirname), '.tmp-hash-'));
    try {
      fs.mkdirSync(path.join(tmp, 'concepts'));
      fs.writeFileSync(path.join(tmp, 'course.json'), '{\n}\n');
      fs.writeFileSync(path.join(tmp, 'concepts', 'a.json'), '{\n"id": "a"\n}\n');
      const lf = contentSourceHash(tmp);
      fs.writeFileSync(path.join(tmp, 'concepts', 'a.json'), '{\r\n"id": "a"\r\n}\r\n');
      expect(contentSourceHash(tmp)).toBe(lf);
      fs.writeFileSync(path.join(tmp, 'concepts', 'a.json'), '{\n"id": "b"\n}\n');
      expect(contentSourceHash(tmp)).not.toBe(lf);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });

  it('hashes the generated files, with CRLF equal to LF and any edit or extra chunk changing it', () => {
    const tmp = fs.mkdtempSync(path.join(fs.realpathSync(import.meta.dirname), '.tmp-hash-'));
    try {
      const dir = path.join(tmp, 'src', 'generated');
      fs.mkdirSync(path.join(dir, 'concepts'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'search.json'), '[]\n');
      fs.writeFileSync(path.join(dir, 'concepts', 'a.json'), '{\n"x": 1\n}\n');
      const lf = generatedHash(tmp);
      fs.writeFileSync(path.join(dir, 'concepts', 'a.json'), '{\r\n"x": 1\r\n}\r\n');
      expect(generatedHash(tmp)).toBe(lf);
      fs.writeFileSync(path.join(dir, 'concepts', 'a.json'), '{\n"x": 2\n}\n');
      expect(generatedHash(tmp)).not.toBe(lf);
      fs.writeFileSync(path.join(dir, 'concepts', 'a.json'), '{\n"x": 1\n}\n');
      fs.writeFileSync(path.join(dir, 'concepts', 'b.json'), '{}\n');
      expect(generatedHash(tmp)).not.toBe(lf);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });
});

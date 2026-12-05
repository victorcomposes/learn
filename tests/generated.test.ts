import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentSourceHash } from '../scripts/contentHash.ts';

const root = path.resolve(import.meta.dirname, '..');

describe('generated content', () => {
  it('was built from the current concepts, labs and course.json (run npm run build:content if this fails)', () => {
    const generated = JSON.parse(fs.readFileSync(path.join(root, 'src', 'generated', 'content.json'), 'utf8')) as { sourceHash?: string };
    expect(generated.sourceHash, 'src/generated/content.json is older than its sources: run npm run build:content').toBe(contentSourceHash(root));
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
});

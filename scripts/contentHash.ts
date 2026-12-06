// Two hashes. `contentSourceHash` covers every content source: concepts/*.json, labs/**/*.js and course.json.
// `generatedHash` covers the files the build writes beside the index: src/generated/concepts/*.json and src/generated/search.json.
// Line endings are normalised, so a Windows checkout and a Linux checkout give the same hash.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function files(dir: string, ext: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p, ext) : e.name.endsWith(ext) ? [p] : [];
  });
}

export function contentSourceHash(root: string, conceptsDir = path.join(root, 'concepts')): string {
  const list = [
    ...files(conceptsDir, '.json').map((p) => ['concepts/' + path.relative(conceptsDir, p), p]),
    ...files(path.join(root, 'labs'), '.js').map((p) => [path.relative(root, p), p]),
    ['course.json', path.join(root, 'course.json')],
  ].map(([name, p]) => [name!.split(path.sep).join('/'), p!] as const).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const h = crypto.createHash('sha256');
  for (const [name, p] of list) h.update(`${name}\n${fs.readFileSync(p, 'utf8').replace(/\r\n?/g, '\n')}\n`);
  return h.digest('hex');
}

/** A hash of src/generated/concepts/*.json and src/generated/search.json, so a hand-edited or stale chunk is found. */
export function generatedHash(root: string): string {
  const dir = path.join(root, 'src', 'generated');
  const list = [...files(path.join(dir, 'concepts'), '.json'), path.join(dir, 'search.json')]
    .map((p) => [path.relative(dir, p).split(path.sep).join('/'), p] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const h = crypto.createHash('sha256');
  for (const [name, p] of list) h.update(`${name}\n${fs.readFileSync(p, 'utf8').replace(/\r\n?/g, '\n')}\n`);
  return h.digest('hex');
}

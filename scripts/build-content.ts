// npm run build:content
// Validates concepts/*.json and course.json, builds each lesson with the animated-diagram engine
// into public/lessons/<id>.html, proves each lab in Node, and writes src/generated/content.json.
// It writes every part that passed, prints one FAIL line per problem, and exits 1 if any part failed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateConcept, validateCourse } from '../src/content/validate.ts';
import type { Concept, Content, Course, Track } from '../src/content/types.ts';
import { proveLab } from './labproof.ts';
import { contentSourceHash } from './contentHash.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = process.env.ANIMATED_DIAGRAM_BUILD || path.join(os.homedir(), '.claude', 'skills', 'animated-diagram', 'build.mjs');
const lessonsDir = path.join(root, 'public', 'lessons');
const outFile = path.join(root, 'src', 'generated', 'content.json');
// a test hook: build from a copy of the concepts, for example to try a schema change before the real files have it
const conceptsDir = process.env.ANNEAL_CONCEPTS_DIR ? path.resolve(process.env.ANNEAL_CONCEPTS_DIR) : path.join(root, 'concepts');

const failures: string[] = [];
const fail = (where: string, msg: string) => { failures.push(`${where}: ${msg}`); console.error(`FAIL ${where}: ${msg}`); };

if (!fs.existsSync(engine)) {
  console.error(`animated-diagram engine not found at ${engine}\nSet ANIMATED_DIAGRAM_BUILD to the path of its build.mjs.`);
  process.exit(1);
}

fs.mkdirSync(lessonsDir, { recursive: true });
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anneal-'));
const concepts: Concept[] = [];
const tracks = new Map<string, Track | null>();

const files = fs.readdirSync(conceptsDir).filter((f) => f.endsWith('.json')).sort();
for (const file of files) {
  const id = file.slice(0, -5);
  tracks.set(id, null);
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(path.join(conceptsDir, file), 'utf8')); }
  catch (e) { fail(`concepts/${file}`, `not valid JSON (${(e as Error).message})`); continue; }
  const report = validateConcept(raw, id);
  if (report.core.length) { report.core.forEach((m) => fail(`concepts/${file}`, m)); continue; }
  // validateConcept proved the shape of every field read below
  // shortcut: a cast after validation instead of a parser that returns typed data, upgrade if the schema grows
  const c = raw as {
    id: string; track: Track; title: string; why: string; sources?: string[];
    lesson: { steps: { title?: unknown }[] }; cards: Concept['cards'];
    cheatsheet?: Concept['cheatsheet']; lab?: { title: string; prompt: string; hints?: string[] };
  };

  const lessonJson = path.join(tmp, `${id}.json`);
  fs.writeFileSync(lessonJson, JSON.stringify(c.lesson));
  try {
    execFileSync(process.execPath, [engine, lessonJson, path.join(lessonsDir, `${id}.html`)], { stdio: 'pipe' });
  } catch (e) {
    const err = e as { stdout?: Buffer; stderr?: Buffer; message: string };
    fail(`concepts/${file}`, `lesson build failed\n${String(err.stdout ?? '')}${String(err.stderr ?? err.message)}`);
    continue;
  }
  tracks.set(id, c.track);

  const concept: Concept = {
    id: c.id, track: c.track, title: c.title, why: c.why, sources: c.sources ?? [],
    steps: c.lesson.steps.length,
    stepTitles: c.lesson.steps.map((s, i) => (typeof s.title === 'string' ? s.title : `Step ${i + 1}`)),
    cards: c.cards.map(({ id: cid, q, a, step, points }, i) => {
      const bad = report.points.get(i);
      if (bad) bad.forEach((m) => fail(`concepts/${file} points`, m));
      return points && !bad ? { id: cid, q, a, step, points } : { id: cid, q, a, step };
    }),
  };
  if (c.cheatsheet !== undefined) {
    if (report.cheatsheet.length) report.cheatsheet.forEach((m) => fail(`concepts/${file} cheatsheet`, m));
    else concept.cheatsheet = c.cheatsheet;
  }
  if (c.lab !== undefined) {
    if (report.lab.length) report.lab.forEach((m) => fail(`concepts/${file} lab`, m));
    else {
      const proof = await proveLab(path.join(root, 'labs', id));
      if (proof.errors.length || !proof.files) proof.errors.forEach((m) => fail(`labs/${id}`, m));
      else concept.lab = { title: c.lab.title, prompt: c.lab.prompt, hints: c.lab.hints ?? [], ...proof.files };
    }
  }
  concepts.push(concept);
  console.log(`ok   ${id.padEnd(22)} ${c.track.padEnd(8)} ${String(concept.steps).padStart(2)} steps ${String(concept.cards.length).padStart(2)} cards  cheatsheet ${concept.cheatsheet ? 'yes' : 'no '}  lab ${concept.lab ? 'proved' : 'no'}`);
}
fs.rmSync(tmp, { recursive: true, force: true });

// lessons of concepts that no longer build are removed, so the site never serves a stale page
const built = new Set(concepts.map((c) => c.id));
for (const f of fs.readdirSync(lessonsDir)) if (f.endsWith('.html') && !built.has(f.slice(0, -5))) fs.rmSync(path.join(lessonsDir, f));

let courses: Course[] = [];
try {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(root, 'course.json'), 'utf8'));
  const errs = validateCourse(raw, tracks);
  errs.forEach((m) => fail('course.json', m));
  if (!errs.length) {
    // validated above
    courses = (raw as { courses: Course[] }).courses.map((c) => ({ ...c, modules: c.modules.map((m) => ({ ...m, lessons: m.lessons.filter((id) => built.has(id)) })) }));
  }
} catch (e) { fail('course.json', `not readable JSON (${(e as Error).message})`); }

// the test suite compares this hash with the sources, so stale generated content fails `npm test`
const content: Content = { sourceHash: contentSourceHash(root, conceptsDir), courses, concepts };
fs.writeFileSync(outFile, JSON.stringify(content, null, 2) + '\n');
const labs = concepts.filter((c) => c.lab).length, sheets = concepts.filter((c) => c.cheatsheet).length;
console.log(`content: ${concepts.length} concepts, ${labs} labs proved, ${sheets} cheatsheets, ${courses.length} courses, ${courses.flatMap((c) => c.modules).length} modules, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;

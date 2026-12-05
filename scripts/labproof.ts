// Proves a lab in Node: the solution passes every test, the starter fails at least one,
// and both export the same named functions. Each run sits in its own worker thread with a timeout,
// so an infinite loop in a lab file fails the build instead of hanging it.
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { importProblems } from '../src/content/validate.ts';

export interface TestOutcome { name: string; ok: boolean; error?: string }
export interface RunOutcome { exports: [string, string][]; results: TestOutcome[]; loadError: string | null }

const WORKER = `
const { parentPort, workerData } = require('node:worker_threads');
(async () => {
  const out = { exports: [], results: [], loadError: null };
  try {
    const m = await import(workerData.moduleUrl);
    const t = await import(workerData.testsUrl);
    out.exports = Object.keys(m).map((k) => [k, typeof m[k]]);
    if (!Array.isArray(t.tests)) throw new Error('tests.js must export const tests = [ ... ]');
    for (const [i, test] of t.tests.entries()) {
      const name = test && typeof test.name === 'string' ? test.name : 'tests[' + i + ']';
      if (!test || typeof test.run !== 'function') { out.results.push({ name, ok: false, error: 'test has no run function' }); continue; }
      try { await test.run(m); out.results.push({ name, ok: true }); }
      catch (e) { out.results.push({ name, ok: false, error: e && e.message ? e.message : String(e) }); }
    }
  } catch (e) { out.loadError = e && e.message ? e.message : String(e); }
  parentPort.postMessage(out);
})();
`;

export function runInWorker(modulePath: string, testsPath: string, timeoutMs = 5000): Promise<RunOutcome> {
  return new Promise((resolve) => {
    const w = new Worker(WORKER, { eval: true, workerData: { moduleUrl: pathToFileURL(modulePath).href, testsUrl: pathToFileURL(testsPath).href } });
    const timer = setTimeout(() => { void w.terminate(); resolve({ exports: [], results: [], loadError: `timed out after ${timeoutMs} ms` }); }, timeoutMs);
    w.once('message', (out: RunOutcome) => { clearTimeout(timer); void w.terminate(); resolve(out); });
    w.once('error', (e: Error) => { clearTimeout(timer); resolve({ exports: [], results: [], loadError: e.message }); });
  });
}

export interface LabProof { errors: string[]; files?: { starter: string; solution: string; tests: string } }

export async function proveLab(dir: string, timeoutMs = 5000): Promise<LabProof> {
  const names = ['starter.js', 'solution.js', 'tests.js'] as const;
  const missing = names.filter((n) => !fs.existsSync(path.join(dir, n)));
  if (missing.length) return { errors: missing.map((n) => `missing lab file ${path.basename(dir)}/${n}`) };
  const [starter, solution, tests] = names.map((n) => fs.readFileSync(path.join(dir, n), 'utf8')) as [string, string, string];
  const errors = [...importProblems(starter, 'starter.js'), ...importProblems(solution, 'solution.js'), ...importProblems(tests, 'tests.js')];
  if (errors.length) return { errors };

  const sol = await runInWorker(path.join(dir, 'solution.js'), path.join(dir, 'tests.js'), timeoutMs);
  const sta = await runInWorker(path.join(dir, 'starter.js'), path.join(dir, 'tests.js'), timeoutMs);
  if (sol.loadError) errors.push(`solution.js did not load or run: ${sol.loadError}`);
  if (sta.loadError) errors.push(`starter.js did not load or run: ${sta.loadError}`);
  if (errors.length) return { errors };

  if (sol.results.length === 0) errors.push('tests.js exports no tests');
  for (const r of sol.results) if (!r.ok) errors.push(`solution.js fails the test "${r.name}": ${r.error ?? ''}`);
  if (sta.results.length > 0 && sta.results.every((r) => r.ok)) errors.push('starter.js passes every test, so the lab has nothing to do');

  const fns = (o: RunOutcome) => o.exports.filter(([, t]) => t === 'function').map(([k]) => k).sort();
  const notFns = [...sol.exports, ...sta.exports].filter(([, t]) => t !== 'function').map(([k]) => k);
  if (notFns.length) errors.push(`starter.js and solution.js must export only functions, found: ${[...new Set(notFns)].join(', ')}`);
  const a = fns(sta).join(', '), b = fns(sol).join(', ');
  if (!b) errors.push('solution.js exports no functions');
  else if (a !== b) errors.push(`starter.js exports [${a}] but solution.js exports [${b}]`);
  return errors.length ? { errors } : { errors, files: { starter, solution, tests } };
}

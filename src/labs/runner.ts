// Runs the learner's module and the lab tests in a module Web Worker built from Blob URLs.
// The learner's code never runs on the main thread. The worker is killed after the time limit,
// so an infinite loop or a promise that never settles cannot hang the page.

export const TIME_LIMIT_MS = 3000;

export type TestState = 'pass' | 'fail' | 'timeout' | 'skipped';
export interface TestResult { name: string; state: TestState; error?: string; line?: number }
export interface RunResult {
  outcome: 'passed' | 'failed' | 'timeout' | 'error' | 'cancelled';
  tests: TestResult[];
  /** A load or syntax error in the learner's module, or the time-out message. */
  message?: string;
  /** The line of the learner's code the load error points at, when the browser gives one. */
  line?: number;
  ms: number;
}

const WORKER_SOURCE = `
const msg = (e) => (e && typeof e === 'object' && 'message' in e) ? ((e.name && e.name !== 'Error' ? e.name + ': ' : '') + e.message) : String(e);
const url = (src) => URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
// the line of the learner's code in an error's stack, from the frame that names its Blob URL
const lineOf = (e, u) => { const m = new RegExp(u.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&') + ':(\\\\d+):\\\\d+').exec(String(e && e.stack)); return m ? Number(m[1]) : undefined; };
// a module syntax error carries no line in Chrome; a classic script load does, so parse a copy with export blanked
const syntaxLine = (code) => new Promise((resolve) => {
  const src = code.replace(/\\bexport\\s+(default\\s+)?/g, (m) => ' '.repeat(m.length));
  const w = new Worker(url("self.onerror=(m,s,l)=>{postMessage(l);return true};self.onmessage=(e)=>{importScripts(e.data);postMessage(null)}"));
  const t = setTimeout(() => { w.terminate(); resolve(undefined); }, 1000);
  w.onmessage = (e) => { clearTimeout(t); w.terminate(); resolve(typeof e.data === 'number' ? e.data : undefined); };
  w.postMessage(url(src));
});
self.onmessage = async (event) => {
  const { code, tests } = event.data;
  let suite;
  try { suite = await import(url(tests)); } catch (e) { self.postMessage({ type: 'error', message: 'The tests did not load: ' + msg(e) }); return; }
  const list = Array.isArray(suite.tests) ? suite.tests : [];
  self.postMessage({ type: 'names', names: list.map((t, i) => (t && typeof t.name === 'string') ? t.name : 'Test ' + (i + 1)) });
  const codeUrl = url(code);
  let mod;
  try { mod = await import(codeUrl); } catch (e) {
    let line = lineOf(e, codeUrl);
    if (line === undefined && e && e.name === 'SyntaxError') line = await syntaxLine(code);
    self.postMessage({ type: 'error', message: 'Your code did not load: ' + msg(e), line });
    return;
  }
  for (let i = 0; i < list.length; i++) {
    self.postMessage({ type: 'start', i });
    try { await list[i].run(mod); self.postMessage({ type: 'result', i, ok: true }); }
    catch (e) { self.postMessage({ type: 'result', i, ok: false, error: msg(e), line: lineOf(e, codeUrl) }); }
  }
  self.postMessage({ type: 'done' });
};
`;

type WorkerMessage =
  | { type: 'names'; names: string[] }
  | { type: 'start'; i: number }
  | { type: 'result'; i: number; ok: boolean; error?: string; line?: number }
  | { type: 'error'; message: string; line?: number }
  | { type: 'done' };

/** Runs the tests. Aborting the signal, for example when the learner leaves the page, kills the worker. */
export function runLab(code: string, tests: string, opts: { limitMs?: number; signal?: AbortSignal } = {}): Promise<RunResult> {
  const limitMs = opts.limitMs ?? TIME_LIMIT_MS;
  return new Promise((resolve) => {
    const started = performance.now();
    const workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
    const worker = new Worker(workerUrl, { type: 'module', name: 'lab-runner' });
    let results: TestResult[] = [];
    let running = -1;
    let settled = false;
    const finish = (outcome: RunResult['outcome'], message?: string, line?: number) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      resolve({ outcome, tests: results, ms: Math.round(performance.now() - started), ...(message !== undefined ? { message } : {}), ...(line !== undefined ? { line } : {}) });
    };
    const onAbort = () => finish('cancelled');
    if (opts.signal?.aborted) { onAbort(); return; }
    opts.signal?.addEventListener('abort', onAbort);
    const timer = setTimeout(() => {
      results = results.map((r, i) => (i === running ? { ...r, state: 'timeout' } : r));
      finish('timeout', `Stopped after ${limitMs / 1000} seconds. Look for a loop that never ends or a promise that never settles.`);
    }, limitMs);
    worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const m = e.data;
      if (m.type === 'names') results = m.names.map((name) => ({ name, state: 'skipped' }));
      else if (m.type === 'start') running = m.i;
      else if (m.type === 'result') {
        results = results.map((r, i) => (i === m.i ? { name: r.name, state: m.ok ? 'pass' : 'fail', ...(m.error !== undefined ? { error: m.error } : {}), ...(m.line !== undefined ? { line: m.line } : {}) } : r));
      } else if (m.type === 'error') finish('error', m.message, m.line);
      else finish(results.length > 0 && results.every((r) => r.state === 'pass') ? 'passed' : 'failed');
    };
    worker.onerror = (e) => { e.preventDefault(); finish('error', e.message || 'The worker stopped with an error.'); };
    worker.postMessage({ code, tests });
  });
}

import { useEffect, useRef, useState, type RefObject } from 'react';
import { conceptById, groupByCourse, orderedConcepts, useConcept } from '../content/content.ts';
import { type Concept } from '../content/types.ts';
import type { AppState } from '../state/model.ts';
import { gradeLab, labEntry, labStatus, openLab, recordLabRun, revealLabSolution, saveLabCode } from '../state/rules.ts';
import { GRADE_NAMES, intervalLabel } from '../state/sm2.ts';
import { store } from '../state/store.ts';
import { CodeView, Editor, type EditorHandle } from '../labs/Editor.tsx';
import { runLab, type RunResult } from '../labs/runner.ts';
import { Icon, LabPill, LoadState, Prose, TrackLabel, dateLabel, plural } from '../components/bits.tsx';

export function LabList({ state }: { state: AppState }) {
  const now = Date.now();
  const groups = groupByCourse((c) => c.labTitle !== undefined);
  const without = orderedConcepts.filter((c) => c.labTitle === undefined);
  return (
    <div className="page">
      <h1 tabIndex={-1} className="page-title">Labs</h1>
      <p className="lede">Write the code yourself. Tests run in your browser, in a sandboxed worker. A passing lab comes back on your review schedule, to rebuild from memory.</p>
      {groups.length === 0 ? <div className="empty">No labs yet.</div> : groups.map(({ course, modules }) => (
        <section key={course.id} className="course-group" aria-labelledby={`cg-${course.id}`}>
          <h2 id={`cg-${course.id}`} className="group-h">{course.title}</h2>
            <div className="module-cols">
          {modules.map(({ module, concepts }) => (
            <section key={module.id} className="module-group" aria-labelledby={`mg-${module.id}`}>
              <h3 id={`mg-${module.id}`} className="module-h">{module.title}</h3>
              <ul className="lab-grid">
                {concepts.map((c) => {
                  const st = labStatus(c, state, now);
                  const sch = state.labs[c.id]?.schedule;
                  return (
                    <li key={c.id}>
                      <a className="tile lab-tile" href={`#/labs/${c.id}`}>
                        <span className="tile-top"><TrackLabel track={c.track} /><LabPill status={st} due={sch?.due ?? null} /></span>
                        <span className="tile-title">{c.labTitle}</span>
                        <span className="tile-sub">{c.title}</span>
                        <span className="tile-foot">{st === 'due' ? 'Due now: rebuild it from memory' : sch ? `Returns ${dateLabel(sch.due, now)}` : st === 'started' ? 'Your code is saved' : 'Open it to start'}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          </div>
        </section>
      ))}
      {without.length ? <p className="muted small">No lab yet for {without.map((c) => c.title).join(', ')}.</p> : null}
    </div>
  );
}

function LineLink({ line, onGo }: { line: number; onGo: (line: number) => void }) {
  return <button type="button" className="line-link" onClick={() => onGo(line)}>Line {line}</button>;
}

function ResultList({ result, headRef, onGo }: { result: RunResult; headRef: RefObject<HTMLHeadingElement | null>; onGo: (line: number) => void }) {
  const passed = result.tests.filter((t) => t.state === 'pass').length;
  return (
    <section className={`results out-${result.outcome}`} aria-labelledby="results-h">
      <h2 id="results-h" ref={headRef} tabIndex={-1} className="results-h">
        {result.outcome === 'passed' ? <><Icon name="check" /> All {plural(result.tests.length, 'test')} pass</>
          : result.outcome === 'timeout' ? <><Icon name="clock" /> Timed out</>
          : result.outcome === 'error' ? <><Icon name="x" /> Your code did not run</>
          : <><Icon name="x" /> {passed} of {plural(result.tests.length, 'test')} pass</>}
        <span className="muted small">{result.ms} ms</span>
      </h2>
      {result.message ? <p className="results-msg"><code>{result.message}</code>{result.line ? <LineLink line={result.line} onGo={onGo} /> : null}</p> : null}
      <ol className="test-list">
        {result.tests.map((t, i) => (
          <li key={i} className={`t-${t.state}`}>
            <span className="t-mark" aria-hidden="true">{t.state === 'pass' ? <Icon name="check" size={15} /> : t.state === 'skipped' ? '–' : <Icon name="x" size={15} />}</span>
            <span className="t-body">
              <span className="t-name">{t.name}</span>
              <span className="sr-only">{t.state === 'pass' ? 'passed' : t.state === 'fail' ? 'failed' : t.state === 'timeout' ? 'timed out' : 'not run'}</span>
              {t.error ? <span className="t-err-row"><code className="t-err">{t.error}</code>{t.line ? <LineLink line={t.line} onGo={onGo} /> : null}</span> : null}
              {t.state === 'timeout' ? <span className="t-err">This test was running when time ran out.</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LabView({ concept, state }: { concept: Concept; state: AppState }) {
  const lab = concept.lab;
  const editor = useRef<EditorHandle>(null);
  // a due lab starts a rebuild before the editor reads its first text
  const [initial] = useState(() => labEntry(openLab(store.get(), concept, Date.now()), concept).code);
  useEffect(() => { store.update((s) => openLab(s, concept, Date.now())); }, [concept]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [note, setNote] = useState('');
  const save = useRef<ReturnType<typeof setTimeout> | null>(null);
  // the newest editor text, kept by onChange, so leaving the page saves it even after the editor is gone
  const latest = useRef<string | null>(null);
  const runAbort = useRef<AbortController | null>(null);
  const resultHead = useRef<HTMLHeadingElement>(null);
  const solutionHead = useRef<HTMLHeadingElement>(null);
  const entry = labEntry(state, concept);
  const now = Date.now();
  const status = labStatus(concept, state, now);

  useEffect(() => () => {
    // keep the last keystrokes when the learner leaves before the autosave fires, and stop a running test
    if (save.current) { clearTimeout(save.current); save.current = null; }
    const text = latest.current;
    if (text !== null) store.update((s) => saveLabCode(s, concept, text));
    runAbort.current?.abort();
  }, [concept]);

  // a new result or the solution panel: bring it into view and move focus to its heading
  const reveal = (el: HTMLElement | null) => {
    if (!el) return;
    el.focus({ preventScroll: true });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.closest('section')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  };
  useEffect(() => { if (result) reveal(resultHead.current); }, [result]);
  useEffect(() => { if (solution) reveal(solutionHead.current); }, [solution]);

  if (!lab) return null;

  const onChange = (text: string) => {
    latest.current = text;
    if (save.current) clearTimeout(save.current);
    save.current = setTimeout(() => { save.current = null; store.update((s) => saveLabCode(s, concept, text)); }, 400);
  };
  const run = async () => {
    const code = editor.current?.getText() ?? '';
    setRunning(true); setNote('');
    runAbort.current?.abort();
    const ac = new AbortController();
    runAbort.current = ac;
    const r = await runLab(code, lab.tests, { signal: ac.signal });
    if (r.outcome === 'cancelled') return; // the learner left the page
    setRunning(false); setResult(r);
    store.update((s) => recordLabRun(s, concept, code, r.outcome === 'passed', Date.now()));
  };
  const goToLine = (line: number) => editor.current?.goToLine(line);
  const reset = () => {
    editor.current?.replace(lab.starter);
    setResult(null);
    setNote('The editor now holds the starter code. Press Ctrl+Z in the editor to undo.');
  };
  const showSolution = () => {
    if (entry.rebuilding) store.update((s) => revealLabSolution(s, concept, Date.now()));
    setSolution(true);
  };

  return (
    <div className="page lab-page">
      <div className="lab-head">
        <div>
          <a className="back" href="#/labs">Labs</a>
          <h1 tabIndex={-1} className="page-title">{lab.title}</h1>
          <p className="muted">{concept.title} · <a href={`#/learn/${concept.id}`}>Watch the lesson</a></p>
        </div>
        <LabPill status={entry.awaitingGrade ? 'done' : status} due={entry.schedule?.due ?? null} />
      </div>
      {entry.rebuilding && !entry.awaitingGrade ? (
        <div className="banner" role="note"><b>Rebuild from memory.</b> This lab is due, so the editor starts from the starter code. Your passing code is kept: Show solution reveals it after one run, and counts as Again.</div>
      ) : null}
      <div className="lab-grid-2">
        <div className="lab-brief">
          <Prose text={lab.prompt} className="prose" />
          {lab.hints.length ? (
            <section className="hints" aria-labelledby="hints-h">
              <h2 id="hints-h" className="eyebrow">Hints</h2>
              <ol>{lab.hints.slice(0, hints).map((h, i) => <li key={i}><Prose text={h} /></li>)}</ol>
              {hints < lab.hints.length ? (
                <button type="button" className="btn ghost" onClick={() => setHints((n) => n + 1)}><Icon name="bulb" size={16} /> Show hint {hints + 1} of {lab.hints.length}</button>
              ) : <p className="muted small">That is every hint.</p>}
            </section>
          ) : null}
        </div>
        <div className="lab-work">
          <div className="editor-frame">
            <div className="editor-bar"><span className="eyebrow">{concept.id}.js</span><span className="muted small">Saved in this browser · Esc then Tab leaves the editor</span></div>
            <Editor initial={initial} label={`Code for ${lab.title}`} onChange={onChange} handle={editor} />
          </div>
          <div className="lab-actions">
            <button type="button" className="btn primary" onClick={() => void run()} disabled={running}><Icon name="play" size={16} /> {running ? 'Running' : 'Run tests'}</button>
            <button type="button" className="btn" onClick={reset}>Reset to starter</button>
            <button type="button" className="btn" onClick={showSolution} disabled={!entry.ran || solution} aria-describedby="sol-note">Show solution</button>
          </div>
          <p id="sol-note" className="muted small" aria-live="polite">
            {note || (!entry.ran ? 'Show solution unlocks after one run.' : entry.rebuilding && !entry.awaitingGrade && !solution ? 'Show solution counts as Again: the lab returns tomorrow.' : '')}
          </p>
          {entry.awaitingGrade ? (
            <section className="grade-lab" aria-labelledby="grade-lab-h">
              <h2 id="grade-lab-h">You rebuilt it. How hard was it?</h2>
              <div className="grades three" role="group" aria-label="Grade this rebuild">
                {([2, 3, 4] as const).map((g) => (
                  <button key={g} type="button" className={`grade g${g}`} onClick={() => store.update((s) => gradeLab(s, concept, g, Date.now()))}>
                    <b>{GRADE_NAMES[g]}</b><small>{intervalLabel(entry.schedule, g)}</small>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
          {result ? <ResultList result={result} headRef={resultHead} onGo={goToLine} /> : null}
          {result?.outcome === 'passed' && !entry.awaitingGrade && entry.schedule ? (
            <p className="done-note"><Icon name="check" /> Lab done. It returns {dateLabel(entry.schedule.due, now)} to rebuild from memory.</p>
          ) : null}
          {solution ? <SolutionPanel concept={concept} lastPassing={entry.lastPassing} headRef={solutionHead} /> : null}
        </div>
      </div>
    </div>
  );
}

function SolutionPanel({ concept, lastPassing, headRef }: { concept: Concept; lastPassing: string | null; headRef: RefObject<HTMLHeadingElement | null> }) {
  const [tab, setTab] = useState<'ref' | 'mine'>('ref');
  const code = tab === 'ref' ? concept.lab?.solution ?? '' : lastPassing ?? '';
  return (
    <section className="solution" aria-labelledby="sol-h">
      <div className="sol-head">
        <h2 id="sol-h" ref={headRef} tabIndex={-1}>Solution</h2>
        {lastPassing ? (
          <div className="seg" role="group" aria-label="Which code">
            <button type="button" aria-pressed={tab === 'ref'} onClick={() => setTab('ref')}>Reference</button>
            <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>Your last pass</button>
          </div>
        ) : null}
      </div>
      <CodeView key={tab} code={code} label={tab === 'ref' ? 'Reference solution' : 'Your last passing code'} />
    </section>
  );
}

export function Labs({ id, state }: { id: string | null; state: AppState }) {
  if (!id) return <LabList state={state} />;
  return <LabPage id={id} state={state} />;
}

function LabPage({ id, state }: { id: string; state: AppState }) {
  const meta = conceptById.get(id);
  const loaded = useConcept(id);
  if (meta?.labTitle === undefined) {
    return (
      <div className="page narrow">
        <h1 tabIndex={-1} className="page-title">{meta ? 'No lab for this lesson yet' : 'Lab not found'}</h1>
        <p>{meta ? <>There is no lab for <a href={`#/learn/${meta.id}`}>{meta.title}</a> yet.</> : 'This lab does not exist.'} <a href="#/labs">See all labs</a>.</p>
      </div>
    );
  }
  if (loaded.status !== 'ready') return <LoadState load={loaded} what="the lab" title={meta.labTitle} />;
  return <LabView key={id} concept={loaded.value} state={state} />;
}

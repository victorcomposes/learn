import { useEffect, useRef, useState, type RefObject } from 'react';
import { content, conceptById, moduleOf, nextConcept, orderedConcepts } from '../content/content.ts';
import { TRACK_NAMES } from '../content/types.ts';
import type { AppState } from '../state/model.ts';
import { continueLesson, labStatus, lessonStatus, markLessonStep, STATUS_NAMES, type LessonStatus } from '../state/rules.ts';
import { store } from '../state/store.ts';
import type { Theme } from '../theme.ts';
import { Icon, Meter, Prose, StatusPill, plural } from '../components/bits.tsx';
import { LessonFrame } from '../components/LessonFrame.tsx';
import { useDialog } from '../components/useDialog.ts';

function ProgressPanel({ state }: { state: AppState }) {
  const counts: Record<LessonStatus, number> = { new: 0, progress: 0, learned: 0, relearn: 0 };
  for (const c of orderedConcepts) counts[lessonStatus(c, state)]++;
  const total = orderedConcepts.length;
  return (
    <section className="progress-panel" aria-labelledby="progress-h">
      <div className="pp-head">
        <h2 id="progress-h" className="eyebrow">Your progress</h2>
        <span className="pp-num">{counts.learned} of {total} learned</span>
      </div>
      <Meter value={counts.learned} max={total} label="Lessons learned" />
      <ul className="pp-counts">
        {(['progress', 'relearn', 'new'] as const).map((k) => (
          <li key={k}><span className={`dot st-${k}`} aria-hidden="true" />{STATUS_NAMES[k]} <b>{counts[k]}</b></li>
        ))}
      </ul>
    </section>
  );
}

export function CourseTree({ state, current, onNavigate }: { state: AppState; current: string | null; onNavigate?: () => void }) {
  return (
    <nav className="tree" aria-label="Course">
      {content.course.map((m) => {
        const lessons = m.lessons.map((id) => conceptById.get(id)).filter((c) => c !== undefined);
        const learned = lessons.filter((c) => lessonStatus(c, state) === 'learned').length;
        return (
          <section key={m.id} className="tree-module" aria-labelledby={`mod-${m.id}`}>
            <div className="tm-head">
              <div>
                <span className="eyebrow">{TRACK_NAMES[m.track]}</span>
                <h3 id={`mod-${m.id}`}>{m.title}</h3>
              </div>
              <span className="tm-count" aria-label={`${learned} of ${lessons.length} learned`}>{learned}/{lessons.length}</span>
            </div>
            <ol className="tm-list">
              {lessons.map((c) => {
                const st = lessonStatus(c, state);
                return (
                  <li key={c.id}>
                    <a className="tm-row" href={`#/learn/${c.id}`} aria-current={c.id === current ? 'page' : undefined} onClick={onNavigate}>
                      <span className={`dot st-${st}`} aria-hidden="true" />
                      <span className="tm-title">{c.title}</span>
                      <StatusPill status={st} />
                    </a>
                  </li>
                );
              })}
              {m.planned.map((t) => (
                <li key={t} className="tm-row planned">
                  <span className="dot" aria-hidden="true" />
                  <span className="tm-title">{t}</span>
                  <span className="pill planned-pill">Planned</span>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </nav>
  );
}

function Sidebar({ state, current, onNavigate }: { state: AppState; current: string | null; onNavigate?: () => void }) {
  return (
    <div className="sidebar-inner">
      <ProgressPanel state={state} />
      <CourseTree state={state} current={current} {...(onNavigate ? { onNavigate } : {})} />
    </div>
  );
}

function Drawer({ open, onClose, state, current, opener }: { open: boolean; onClose: () => void; state: AppState; current: string | null; opener: RefObject<HTMLButtonElement | null> }) {
  const ref = useRef<HTMLDialogElement>(null);
  useDialog(ref, open, opener);
  return (
    <dialog ref={ref} className="drawer" aria-label="Course" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="drawer-head">
        <span className="eyebrow">Course</span>
        <button type="button" className="btn icon-btn" onClick={onClose} aria-label="Close the course list"><Icon name="x" /></button>
      </div>
      <Sidebar state={state} current={current} onNavigate={onClose} />
    </dialog>
  );
}

function LearnIndex({ state }: { state: AppState }) {
  const next = continueLesson(content, state);
  return (
    <div className="learn-index">
      <h1 tabIndex={-1} className="page-title">Learn</h1>
      <p className="lede">Each lesson is a short animated walk through one idea. Its quiz, its lab and its cheatsheet follow it.</p>
      {next ? (
        <a className="continue-card" href={`#/learn/${next.id}`}>
          <span className="eyebrow">{state.lessons[next.id]?.lastStep ? 'Continue' : 'Start here'}</span>
          <span className="cc-title">{next.title}</span>
          <Prose text={next.why} className="cc-why" />
          <span className="cc-meta">{moduleOf.get(next.id)?.title} · {plural(next.steps, 'step')}</span>
        </a>
      ) : (
        <div className="empty">You have learned every lesson. Review keeps them fresh.</div>
      )}
      <div className="learn-index-tree"><Sidebar state={state} current={null} /></div>
    </div>
  );
}

const SIDEBAR_KEY = 'anneal.ui.sidebar';
const readCollapsed = () => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'; } catch { return false; } };

/** Whether the course sidebar is collapsed on a lesson page. A per-browser convenience, kept outside the progress document. */
function useCollapsed(): [boolean, (v: boolean) => void] {
  const [c, setC] = useState(readCollapsed);
  return [c, (v) => { setC(v); try { localStorage.setItem(SIDEBAR_KEY, v ? 'collapsed' : 'open'); } catch { /* storage blocked: the choice lasts for this page */ } }];
}
const narrow = () => matchMedia('(max-width: 1023px)').matches;

function LessonView({ id, state, theme, openSearch, collapsed, setCollapsed }: { id: string; state: AppState; theme: Theme; openSearch: () => void; collapsed: boolean; setCollapsed: (v: boolean) => void }) {
  const concept = conceptById.get(id);
  const [drawer, setDrawer] = useState(false);
  const courseBtn = useRef<HTMLButtonElement>(null);
  const progress = state.lessons[id];
  const [step, setStep] = useState(progress?.lastStep ?? 0);
  // resume an unfinished lesson at its last step; a learned lesson starts over
  const [params] = useState<Record<string, string>>(() => (progress && !progress.learned && progress.lastStep > 1 ? { step: String(progress.lastStep) } : {}));
  useEffect(() => { setDrawer(false); }, [id]);
  if (!concept) return <MissingLesson />;
  const learned = progress?.learned ?? false;
  const next = nextConcept(id);
  const lab = concept.lab ? labStatus(concept, state, Date.now()) : null;
  const module = moduleOf.get(id);
  return (
    <div className="lesson">
      <h1 className="sr-only" tabIndex={-1}>{concept.title}</h1>
      <div className="lesson-stage">
        <LessonFrame
          conceptId={id}
          title={concept.title}
          theme={theme}
          params={params}
          onSearchKey={openSearch}
          onStep={(s, total) => { setStep(s); store.update((st) => markLessonStep(st, id, s, total)); }}
          skipTarget
        />
      </div>
      <div className={`lesson-bar${learned ? ' is-done' : ''}`}>
        <div className="lb-left">
          <button ref={courseBtn} type="button" className={`btn course-btn${collapsed ? ' show-wide' : ''}`} aria-label="Course list"
            onClick={() => { if (narrow()) setDrawer(true); else setCollapsed(false); }}>
            <Icon name="menu" /> <span className="cb-text">Course</span>
          </button>
          <div className="lb-step">
            <span className="lb-module">{module?.title}</span>
            <span className="lb-count" aria-live="polite">{step > 0 ? `Step ${step} of ${concept.steps}` : `${concept.steps} steps`}</span>
            <Meter value={Math.max(step, learned ? concept.steps : 0)} max={concept.steps} label="Lesson steps seen" />
          </div>
        </div>
        {learned ? (
          <div className="lb-actions" role="group" aria-label="Next actions">
            {/* a phone shows the short labels in one row, so the step text stays above the fold */}
            <a className="btn primary" href={`#/review/${id}`} aria-label={`Quiz me, ${plural(concept.cards.length, 'card')}`}><span className="lb-long">Quiz me ({plural(concept.cards.length, 'card')})</span><span className="lb-short">Quiz ({concept.cards.length})</span></a>
            {lab ? <a className="btn" href={`#/labs/${id}`} aria-label="Open the lab"><span className="lb-long">Open the lab</span><span className="lb-short">Lab</span></a> : null}
            {concept.cheatsheet ? <a className="btn" href={`#/cheatsheets/${id}`} aria-label="Cheatsheet"><span className="lb-long">Cheatsheet</span><span className="lb-short">Sheet</span></a> : null}
            {next ? <a className="btn" href={`#/learn/${next.id}`} aria-label={`Next lesson: ${next.title}`}><span className="lb-long">Next lesson</span><span className="lb-short">Next</span> <Icon name="arrow" size={16} /></a> : null}
          </div>
        ) : (
          <p className="lb-hint">At the last step this bar offers the quiz, the lab and the cheatsheet.</p>
        )}
      </div>
      <Drawer open={drawer} onClose={() => setDrawer(false)} state={state} current={id} opener={courseBtn} />
    </div>
  );
}

function MissingLesson() {
  return (
    <div className="page narrow">
      <h1 tabIndex={-1} className="page-title">Lesson not found</h1>
      <p>This lesson does not exist. <a href="#/learn">See all lessons</a>.</p>
    </div>
  );
}

export function Learn({ id, state, theme, openSearch }: { id: string | null; state: AppState; theme: Theme; openSearch: () => void }) {
  const [collapsed, setCollapsed] = useCollapsed();
  const hidden = collapsed && id !== null;
  // the lesson comes first in the DOM, so Skip to content and Tab reach it before the course tree
  return (
    <div className={`learn${hidden ? ' collapsed' : ''}`}>
      <div className="learn-main">
        {id ? <LessonView key={id} id={id} state={state} theme={theme} openSearch={openSearch} collapsed={hidden} setCollapsed={setCollapsed} /> : <LearnIndex state={state} />}
      </div>
      <aside id="course-sidebar" className="sidebar" aria-label="Course and progress" hidden={hidden}>
        {id ? (
          <div className="sb-head">
            <span className="eyebrow">Course</span>
            <button type="button" className="btn small ghost" aria-controls="course-sidebar" aria-expanded={!hidden} onClick={() => setCollapsed(true)}>Hide</button>
          </div>
        ) : null}
        <Sidebar state={state} current={id} />
      </aside>
    </div>
  );
}

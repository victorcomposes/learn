import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { content, conceptById, courseConcepts, courseOf, moduleOf, nextConcept } from '../content/content.ts';
import type { ConceptMeta, Course } from '../content/types.ts';
import type { AppState } from '../state/model.ts';
import { continueLesson, courseLessonIds, courseOfLesson, labStatus, lessonStatus, markLessonStep, STATUS_NAMES, withStep, type LessonStatus } from '../state/rules.ts';
import { store } from '../state/store.ts';
import { groupParts, startsOpen, treeChoices, useChoices } from '../state/tree.ts';
import type { Theme } from '../theme.ts';
import { Icon, Meter, Prose, StatusPill, TrackLabel, plural } from '../components/bits.tsx';
import { LessonFrame } from '../components/LessonFrame.tsx';
import { useDialog } from '../components/useDialog.ts';

function ProgressPanel({ state, course }: { state: AppState; course: Course }) {
  const counts: Record<LessonStatus, number> = { new: 0, progress: 0, learned: 0, relearn: 0 };
  const lessons = courseConcepts(course);
  for (const c of lessons) counts[lessonStatus(c, state)]++;
  const total = lessons.length;
  const planned = course.modules.reduce((n, m) => n + m.planned.length, 0);
  return (
    <section className="progress-panel" aria-labelledby="progress-h">
      <div className="pp-head">
        <h2 id="progress-h" className="eyebrow">Your progress</h2>
        {total ? <span className="pp-num">{counts.learned} of {total} learned</span> : null}
      </div>
      <p className="pp-course">{course.title}</p>
      {total ? (
        <>
          <Meter value={counts.learned} max={total} label={`Lessons learned in ${course.title}`} />
          <ul className="pp-counts">
            {(['progress', 'relearn', 'new'] as const).map((k) => (
              <li key={k}><span className={`dot st-${k}`} aria-hidden="true" />{STATUS_NAMES[k]} <b>{counts[k]}</b></li>
            ))}
          </ul>
        </>
      ) : <p className="muted small">No lesson is written yet. {plural(planned, 'lesson')} planned.</p>}
    </section>
  );
}

/** The number at the right of a tree heading: learned of built lessons, or how many are planned. */
function Count({ learned, built, planned }: { learned: number; built: number; planned: number }) {
  return built > 0
    ? <span className="tg-count"><span aria-hidden="true">{learned}/{built}</span><span className="sr-only">{learned} of {built} learned</span></span>
    : <span className="tg-count"><span aria-hidden="true">{planned} planned</span><span className="sr-only">{plural(planned, 'lesson')} planned</span></span>;
}

interface GroupProps {
  kind: 'course' | 'part' | 'module';
  Tag: 'h3' | 'h4' | 'h5';
  title: string;
  eyebrow?: ReactNode;
  count: ReactNode;
  open: boolean;
  onToggle: () => void;
  /** Shown under a closed heading, so a collapsed group never hides the current lesson. */
  pinned: ReactNode;
  /** A module's id, so a search result can find it. */
  moduleId?: string;
  /** The module a search result opened: it gets a mark. */
  target?: boolean;
  children: ReactNode;
}

/** A collapsible tree level. The heading holds the one button, and the body is not rendered while closed. */
function Group({ kind, Tag, title, eyebrow, count, open, onToggle, pinned, moduleId, target, children }: GroupProps) {
  const uid = useId();
  return (
    <section className={`tg tg-${kind}`} aria-labelledby={`${uid}h`} data-module={moduleId} data-target={target ? '' : undefined}>
      <Tag className="tg-h" id={`${uid}h`}>
        <button type="button" className="tg-btn" aria-expanded={open} aria-controls={`${uid}b`} onClick={onToggle}>
          <Icon name="chevron" size={16} />
          <span className="tg-text">{eyebrow}<span className="tg-title">{title}</span></span>
          {count}
        </button>
      </Tag>
      <div id={`${uid}b`} className="tg-body" hidden={!open}>{open ? children : null}</div>
      {open ? null : pinned}
    </section>
  );
}

function LessonRow({ c, state, current, onNavigate }: { c: ConceptMeta; state: AppState; current: string | null; onNavigate: (() => void) | undefined }) {
  const st = lessonStatus(c, state);
  return (
    <li>
      <a className="tm-row" href={`#/learn/${c.id}`} aria-current={c.id === current ? 'page' : undefined} onClick={onNavigate}>
        <span className={`dot st-${st}`} aria-hidden="true" />
        <span className="tm-title">{c.title}</span>
        <StatusPill status={st} />
      </a>
    </li>
  );
}

/** Scrolls the nearest scrolling pane so `el` sits in its middle. Unlike scrollIntoView, it never moves the page behind. */
function centerIn(box: Element, el: Element) {
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
  box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
}

/**
 * Opens the course, part and module of a module id, then focuses its heading button and centres it in its pane.
 * Returns a function that cancels the pending focus. The search palette calls this when its link equals the current address.
 */
export function revealModule(moduleId: string): () => void {
  for (const course of content.courses) {
    const m = course.modules.find((x) => x.id === moduleId);
    if (!m) continue;
    treeChoices.set(`course:${course.id}`, true);
    if (m.part) treeChoices.set(`part:${course.id}/${m.part}`, true);
    treeChoices.set(`module:${m.id}`, true);
  }
  // after the render that opens it, and after the page moves focus to its heading
  const t = setTimeout(() => {
    const btn = document.querySelector<HTMLElement>(`nav.tree [data-module="${CSS.escape(moduleId)}"] .tg-btn`);
    btn?.focus({ preventScroll: true });
    const box = btn?.closest('.sidebar, .learn-index, .drawer');
    if (btn && box) centerIn(box, btn);
  }, 60);
  return () => clearTimeout(t);
}

export function CourseTree({ state, current, focusModule, onNavigate }: { state: AppState; current: string | null; focusModule: string | null; onNavigate?: () => void }) {
  const choices = useChoices();
  const nav = useRef<HTMLElement>(null);
  // the lesson Start here offers counts as the focus on the index, so its course and module start open
  const focusId = current ?? continueLesson(content, state)?.id ?? null;
  // the current lesson is rendered in every state of its groups, so it can always be scrolled to
  useEffect(() => {
    const row = nav.current?.querySelector('[aria-current="page"]');
    const box = nav.current?.closest('.sidebar, .drawer');
    if (!row || !box) return;
    const r = row.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.top < b.top + 8 || r.bottom > b.bottom - 8) centerIn(box, row);
  }, [current]);
  // a planned lesson in search results opens the tree at its module
  useEffect(() => {
    if (!focusModule) return;
    return revealModule(focusModule);
  }, [focusModule]);
  const tally = (ids: readonly string[]) => {
    const found = ids.map((id) => conceptById.get(id)).filter((c): c is ConceptMeta => c !== undefined);
    return { built: found.length, learned: found.filter((c) => lessonStatus(c, state) === 'learned').length };
  };
  const pinned = (ids: readonly string[]): ReactNode => {
    const c = current && ids.includes(current) ? conceptById.get(current) : undefined;
    return c ? <ul className="tm-list tg-pinned"><LessonRow c={c} state={state} current={current} onNavigate={onNavigate} /></ul> : null;
  };
  const flip = (key: string, open: boolean) => () => treeChoices.set(key, !open);

  return (
    <nav ref={nav} className="tree" aria-label="Courses">
      {content.courses.map((course) => {
        const ids = courseLessonIds(course);
        const courseKey = `course:${course.id}`;
        const courseOpen = choices[courseKey] ?? startsOpen(ids, focusId, state);
        const mixed = new Set(course.modules.map((m) => m.track)).size > 1;
        return (
          <Group key={course.id} kind="course" Tag="h3" title={course.title} open={courseOpen} onToggle={flip(courseKey, courseOpen)} pinned={pinned(ids)}
            count={<Count {...tally(ids)} planned={course.modules.reduce((n, m) => n + m.planned.length, 0)} />}>
            {course.note ? <p className="tc-note">{course.note}</p> : null}
            {groupParts(course.modules).map((g) => {
              const modules = g.modules.map((m) => {
                const mKey = `module:${m.id}`;
                const mOpen = choices[mKey] ?? startsOpen(m.lessons, focusId, state);
                return (
                  <Group key={m.id} kind="module" Tag={g.part ? 'h5' : 'h4'} title={m.title} moduleId={m.id} target={m.id === focusModule} open={mOpen} onToggle={flip(mKey, mOpen)} pinned={pinned(m.lessons)}
                    eyebrow={mixed ? <TrackLabel track={m.track} /> : null}
                    count={<Count {...tally(m.lessons)} planned={m.planned.length} />}>
                    <ol className="tm-list">
                      {m.lessons.map((id) => conceptById.get(id)).filter((c): c is ConceptMeta => c !== undefined).map((c) => (
                        <LessonRow key={c.id} c={c} state={state} current={current} onNavigate={onNavigate} />
                      ))}
                      {m.planned.map((t) => (
                        <li key={t} className="tm-row planned">
                          <span className="dot" aria-hidden="true" />
                          <span className="tm-title">{t}</span>
                          <span className="pill planned-pill">Planned</span>
                        </li>
                      ))}
                    </ol>
                  </Group>
                );
              });
              if (g.part === undefined) return <div key="no-part" className="tg-modules">{modules}</div>;
              const partKey = `part:${course.id}/${g.part}`;
              const partOpen = choices[partKey] ?? true;
              const partIds = g.modules.flatMap((m) => m.lessons);
              return (
                <Group key={g.part} kind="part" Tag="h4" title={g.part} open={partOpen} onToggle={flip(partKey, partOpen)} pinned={pinned(partIds)}
                  count={<Count {...tally(partIds)} planned={g.modules.reduce((n, m) => n + m.planned.length, 0)} />}>
                  <div className="tg-modules">{modules}</div>
                </Group>
              );
            })}
          </Group>
        );
      })}
    </nav>
  );
}

function Sidebar({ state, current, focusModule = null, onNavigate }: { state: AppState; current: string | null; focusModule?: string | null; onNavigate?: () => void }) {
  // the course in focus: the current lesson's, else the one the learner last opened
  const course = courseOfLesson(content, current) ?? courseOfLesson(content, state.lastLesson) ?? courseOfLesson(content, continueLesson(content, state)?.id) ?? content.courses[0];
  return (
    <div className="sidebar-inner">
      {course ? <ProgressPanel state={state} course={course} /> : null}
      <CourseTree state={state} current={current} focusModule={focusModule} {...(onNavigate ? { onNavigate } : {})} />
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
      {/* mounted only while open, so the current lesson scrolls into view each time the drawer opens */}
      {open ? <Sidebar state={state} current={current} onNavigate={onClose} /> : null}
    </dialog>
  );
}

function LearnIndex({ state, focusModule }: { state: AppState; focusModule: string | null }) {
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
          <span className="cc-meta">{courseOf.get(next.id)?.title} · {moduleOf.get(next.id)?.title} · {plural(next.steps, 'step')}</span>
        </a>
      ) : (
        <div className="empty">You have learned every lesson. Review keeps them fresh.</div>
      )}
      <div className="learn-index-tree"><Sidebar state={state} current={null} focusModule={focusModule} /></div>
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
  const visited = useRef(0);
  // resume an unfinished lesson at its last step; a learned lesson starts over
  const [params] = useState<Record<string, string>>(() => (progress && !progress.learned && progress.lastStep > 1 ? { step: String(progress.lastStep) } : {}));
  useEffect(() => { setDrawer(false); }, [id]);
  if (!concept) return <MissingLesson />;
  const learned = progress?.learned ?? false;
  const next = nextConcept(id);
  const lab = concept.labTitle !== undefined ? labStatus(concept, state, Date.now()) : null;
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
          onStep={(s, total) => {
            setStep(s);
            // the steps reached in this sitting, so step 1 counts once the learner moves on
            if (s >= 1 && s <= total) visited.current = withStep(visited.current, s);
            store.update((st) => markLessonStep(st, id, s, total, visited.current));
          }}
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
            <a className="btn primary" href={`#/review/${id}`} aria-label={`Quiz me, ${plural(concept.cardIds.length, 'card')}`}><span className="lb-long">Quiz me ({plural(concept.cardIds.length, 'card')})</span><span className="lb-short">Quiz ({concept.cardIds.length})</span></a>
            {lab ? <a className="btn" href={`#/labs/${id}`} aria-label="Open the lab"><span className="lb-long">Open the lab</span><span className="lb-short">Lab</span></a> : null}
            {concept.sheet ? <a className="btn" href={`#/cheatsheets/${id}`} aria-label="Cheatsheet"><span className="lb-long">Cheatsheet</span><span className="lb-short">Sheet</span></a> : null}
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

export function Learn({ id, module, state, theme, openSearch }: { id: string | null; module: string | null; state: AppState; theme: Theme; openSearch: () => void }) {
  const [collapsed, setCollapsed] = useCollapsed();
  const hidden = collapsed && id !== null;
  // the lesson comes first in the DOM, so Skip to content and Tab reach it before the course tree
  return (
    <div className={`learn${hidden ? ' collapsed' : ''}`}>
      <div className="learn-main">
        {id ? <LessonView key={id} id={id} state={state} theme={theme} openSearch={openSearch} collapsed={hidden} setCollapsed={setCollapsed} /> : <LearnIndex state={state} focusModule={module} />}
      </div>
      <aside id="course-sidebar" className="sidebar" aria-label="Course and progress" hidden={hidden}>
        {id ? (
          <div className="sb-head">
            <span className="eyebrow">Course</span>
            <button type="button" className="btn small ghost" aria-controls="course-sidebar" aria-expanded={!hidden} onClick={() => setCollapsed(true)}>Hide</button>
          </div>
        ) : null}
        {/* a new key when the sidebar returns, so the current lesson scrolls into view */}
        <Sidebar key={hidden ? 'hidden' : 'shown'} state={state} current={id} focusModule={module} />
      </aside>
    </div>
  );
}

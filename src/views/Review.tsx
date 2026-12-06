import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { content, conceptById, nextConcept, orderedConcepts, useConcepts } from '../content/content.ts';
import type { Concept, ConceptMeta } from '../content/types.ts';
import type { AppState } from '../state/model.ts';
import { cardKey, continueLesson, dueCards, dueLabs, gradeCard, lessonStatus, relearnPending, suggestGrade } from '../state/rules.ts';
import { afterGrade, itemLabel, newSession, sessionSummary, type Session } from '../state/session.ts';
import { GRADE_NAMES, intervalLabel, type Grade } from '../state/sm2.ts';
import { store } from '../state/store.ts';
import type { Theme } from '../theme.ts';
import { Icon, Inline, LoadState, dateLabel, plural } from '../components/bits.tsx';
import { LessonFrame } from '../components/LessonFrame.tsx';
import { useDialog } from '../components/useDialog.ts';

/** A concept quiz holds all its cards; a review holds the due cards, then the due labs. */
function startSession(conceptId: string | null, cardId: string | null, state: AppState): { session: Session; labs: ConceptMeta[] } {
  const now = Date.now();
  const c = conceptId ? conceptById.get(conceptId) : undefined;
  const cards = c ? c.cardIds.map((id) => ({ conceptId: c.id, cardId: id })) : dueCards(orderedConcepts, state, now).map((d) => ({ conceptId: d.concept.id, cardId: d.cardId }));
  return { session: newSession(cards, c && cardId ? `${c.id}/${cardId}` : undefined), labs: c ? [] : dueLabs(orderedConcepts, state, now) };
}

function nextDue(state: AppState): number | null {
  const now = Date.now();
  const times = [...Object.values(state.cards).map((s) => s.due), ...Object.values(state.labs).map((l) => l.schedule?.due ?? 0)].filter((d) => d > now);
  return times.length ? Math.min(...times) : null;
}

interface ReplayProps { open: boolean; onClose: () => void; opener: RefObject<HTMLButtonElement | null>; concept: Concept; step: number; cardId: string; theme: Theme }

/** The lesson, large, at the card's step. Nearly the full viewport, so the stage and the step panel sit side by side. */
function ReplayDialog({ open, onClose, opener, concept, step, cardId, theme }: ReplayProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useDialog(ref, open, opener);
  return (
    <dialog ref={ref} className="replay-dialog" aria-labelledby="replay-h" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="rd-head">
        {/* the lesson inside names itself and the step, so the heading only says where the learner is */}
        <h2 id="replay-h" className="eyebrow">Replay · step {step} of {concept.steps}<span className="sr-only">: {concept.stepTitles[step - 1] ?? concept.title}</span></h2>
        <button type="button" className="btn small" onClick={onClose}><Icon name="x" size={16} /> Close <kbd>Esc</kbd></button>
      </div>
      {open ? (
        <LessonFrame key={`${concept.id}/${cardId}`} conceptId={concept.id} title={`${concept.title}, step ${step}`} theme={theme}
          params={{ step: String(step), autoplay: '0' }} onEscape={onClose} className="replay-frame" />
      ) : null}
    </dialog>
  );
}

function LabLinks({ labs }: { labs: ConceptMeta[] }) {
  return (
    <ul className="link-list">
      {labs.map((c) => (
        <li key={c.id}><a href={`#/labs/${c.id}`}><span><b>{c.labTitle}</b><small>{c.title}</small></span><Icon name="arrow" size={16} /></a></li>
      ))}
    </ul>
  );
}

/** The next sensible steps after a quiz: its lab, the next lesson, and the reviews that are due. */
function NextActions({ conceptId, state }: { conceptId: string | null; state: AppState }) {
  const now = Date.now();
  const meta = conceptId ? conceptById.get(conceptId) : undefined;
  const due = dueCards(orderedConcepts, state, now).length + dueLabs(orderedConcepts, state, now).length;
  const next = meta ? nextConcept(meta.id) : continueLesson(content, state);
  const labOpen = meta?.labTitle !== undefined && !state.labs[meta.id]?.passed;
  return (
    <div className="row-actions end-actions">
      {meta && labOpen ? <a className="btn primary" href={`#/labs/${meta.id}`}>Open the lab</a> : null}
      {next ? <a className={`btn${meta && labOpen ? '' : ' primary'}`} href={`#/learn/${next.id}`}>{meta ? 'Next lesson' : 'Continue'}: {next.title} <Icon name="arrow" size={16} /></a> : null}
      {meta && due ? <a className="btn" href="#/review">Review {due} due</a> : null}
      <a className="btn" href="#/">Back to Today</a>
    </div>
  );
}

export function Review({ conceptId, cardId, state, theme }: { conceptId: string | null; cardId: string | null; state: AppState; theme: Theme }) {
  const [start] = useState(() => startSession(conceptId, cardId, state));
  // the session is planned from the index; the card text loads for the lessons it holds
  const ids = useMemo(() => [...new Set(start.session.queue.map((i) => i.conceptId))], [start]);
  const loaded = useConcepts(ids);
  if (conceptId && !conceptById.get(conceptId)) {
    return <div className="page narrow"><h1 tabIndex={-1} className="page-title">Not found</h1><p>This lesson does not exist. <a href="#/learn">See all lessons</a>.</p></div>;
  }
  if (loaded.status !== 'ready') return <LoadState load={loaded} what="the cards" title="Review" />;
  return <ReviewSession start={start} concepts={loaded.value} conceptId={conceptId} state={state} theme={theme} />;
}

function ReviewSession({ start, concepts, conceptId, state, theme }: { start: { session: Session; labs: ConceptMeta[] }; concepts: Map<string, Concept>; conceptId: string | null; state: AppState; theme: Theme }) {
  const labs = start.labs;
  const [session, setSession] = useState(start.session);
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState(false);
  const [replay, setReplay] = useState(false);
  const [answer, setAnswer] = useState('');
  // the ticked key points; never stored, only the grade is
  const [ticks, setTicks] = useState<ReadonlySet<number>>(new Set());
  const headRef = useRef<HTMLHeadingElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const replayBtn = useRef<HTMLButtonElement>(null);
  const item = session.queue[0];
  const concept = item ? concepts.get(item.conceptId) : undefined;
  const card = concept?.cards.find((c) => c.id === item?.cardId);
  const points = card?.points ?? [];
  const suggested = suggestGrade(ticks.size, points.length, touched);

  useEffect(() => { headRef.current?.focus({ preventScroll: true }); }, [item]);

  const reveal = () => { if (!item || shown) return; setShown(true); requestAnimationFrame(() => answerRef.current?.focus({ preventScroll: true })); };
  const grade = (g: Grade) => {
    if (!item || !shown || !concept) return;
    store.update((s) => gradeCard(s, concept, item.cardId, g, Date.now()));
    setSession((prev) => afterGrade(prev, g));
    setShown(false); setReplay(false); setAnswer(''); setTicks(new Set()); setTouched(false);
  };
  const accept = () => { if (suggested !== null) grade(suggested); };

  const actions = useRef({ reveal, grade, accept });
  actions.current = { reveal, grade, accept };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && t.closest('dialog')) return;
      const box = t instanceof HTMLInputElement && t.type === 'checkbox';
      if (box && e.key === 'Enter') { e.preventDefault(); actions.current.accept(); return; }
      if (box && e.key === ' ') return; // Space ticks the box
      if (!box && (t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement)) {
        if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); actions.current.reveal(); }
        return;
      }
      if (e.ctrlKey) return;
      if (e.key === ' ' && !(t instanceof HTMLButtonElement) && !(t instanceof HTMLAnchorElement)) { e.preventDefault(); actions.current.reveal(); }
      else if (e.key.length === 1 && '1234'.includes(e.key)) { e.preventDefault(); actions.current.grade(Number(e.key) as Grade); }
      else if (e.key === 'Enter' && !(t instanceof HTMLButtonElement) && !(t instanceof HTMLAnchorElement)) { e.preventDefault(); actions.current.accept(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (!item || !concept || !card) {
    const sum = sessionSummary(session);
    const relearn = session.again.map((id) => conceptById.get(id)).filter((c): c is ConceptMeta => !!c && lessonStatus(c, state) === 'relearn');
    const nd = nextDue(state);
    if (session.total === 0 && labs.length === 0) {
      return (
        <div className="page narrow review-end">
          <h1 ref={headRef} tabIndex={-1} className="page-title">Nothing is due</h1>
          <p className="lede">{nd ? `Your next review is ${dateLabel(nd)}.` : 'Cards enter review when you take a lesson quiz. Labs enter review when their tests pass.'}</p>
          <div className="row-actions"><a className="btn primary" href="#/learn">Go to Learn</a><a className="btn" href="#/">Back to Today</a></div>
        </div>
      );
    }
    return (
      <div className="page narrow review-end">
        <h1 ref={headRef} tabIndex={-1} className="page-title">{session.total ? 'Session complete' : 'Labs to rebuild'}</h1>
        {session.total ? (
          <>
            <p className="lede">
              You graded {plural(sum.cards, 'card')}{sum.repeats ? `, with ${plural(sum.repeats, 'repeat')} after Again: ${plural(sum.grades, 'grade')} in all` : ''}.
            </p>
            <dl className="tally">
              {([1, 2, 3, 4] as const).map((g) => <div key={g} className={`g${g}`}><dt>{GRADE_NAMES[g]}</dt><dd>{session.tally[g]}</dd></div>)}
            </dl>
          </>
        ) : <p className="lede">No cards are due. These labs are due: rebuild each one from memory.</p>}
        {relearn.length ? (
          <section className="end-block">
            <h2>Re-learn these</h2>
            <p className="muted">You answered Again on these. Watch the lesson, then quiz yourself.</p>
            <ul className="link-list">
              {relearn.map((c) => <li key={c.id}><a href={`#/learn/${c.id}`}><span><b>{c.title}</b><small>Watch the lesson, then get {plural(relearnPending(c, state).length, 'card')} to Good or Easy</small></span><Icon name="arrow" size={16} /></a></li>)}
            </ul>
          </section>
        ) : null}
        {session.total && labs.length ? (
          <section className="end-block">
            <h2>Then rebuild {labs.length === 1 ? 'this lab' : 'these labs'}</h2>
            <LabLinks labs={labs} />
          </section>
        ) : labs.length ? <LabLinks labs={labs} /> : null}
        {session.total ? <NextActions conceptId={conceptId} state={state} /> : <div className="row-actions"><a className="btn" href="#/">Back to Today</a></div>}
      </div>
    );
  }

  const sched = state.cards[cardKey(concept.id, card.id)];
  // a concept quiz on a card that is not due keeps its date for every grade but Again
  const notDue = !!sched && sched.due > Date.now();
  return (
    <div className="page narrow review">
      <div className="review-top">
        <span className="eyebrow">{itemLabel(item, session.total)} · {concept.title}</span>
        {labs.length ? <span className="muted small">then {plural(labs.length, 'lab')}</span> : null}
      </div>
      <div className="meter" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={session.total} aria-valuenow={session.done.length}>
        <span style={{ width: `${(session.done.length / session.total) * 100}%` }} />
      </div>
      <section className="card-face">
        <h1 ref={headRef} tabIndex={-1} className="q"><Inline text={card.q} /></h1>
        <label className="field-label" htmlFor="say">Answer from memory first <span className="muted">(optional, not checked, not saved)</span></label>
        <textarea id="say" rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        {!shown ? (
          <div className="row-actions"><button type="button" className="btn primary" onClick={reveal}>Reveal <kbd>Space</kbd></button></div>
        ) : (
          <>
            <div className="answer" ref={answerRef} tabIndex={-1}>
              <span className="eyebrow">Answer</span>
              <p><Inline text={card.a} /></p>
            </div>
            {/* the grade area: nothing checks the typed answer; the learner compares and grades */}
            <div className="grade-area">
              {points.length ? (
                <fieldset className="points-check">
                  <legend>Which points did you get?</legend>
                  {points.map((p, i) => (
                    <label key={i} className={ticks.has(i) ? 'on' : undefined}>
                      <input type="checkbox" name={`point-${i}`} checked={ticks.has(i)}
                        onChange={() => { setTouched(true); setTicks((prev) => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; }); }} />
                      <span><Inline text={p} /></span>
                    </label>
                  ))}
                </fieldset>
              ) : <p className="grade-prompt">Compare your answer with this one, then grade yourself.</p>}
              <div className="grades" role="group" aria-label="How well did you recall it?">
                {([1, 2, 3, 4] as const).map((g) => (
                  <button key={g} type="button" className={`grade g${g}${suggested === g ? ' suggested' : ''}`} onClick={() => grade(g)}
                    aria-describedby={suggested === g ? 'suggest-note' : undefined}>
                    <b>{GRADE_NAMES[g]}</b><small>{g === 1 ? intervalLabel(sched, 1) : notDue && sched ? `stays ${dateLabel(sched.due)}` : intervalLabel(sched, g)}</small><kbd>{g}</kbd>
                    {suggested === g ? <span className="sugg-tag">Suggested</span> : null}
                  </button>
                ))}
              </div>
              {points.length ? (
                <p id="suggest-note" className="grade-prompt" aria-live="polite">
                  {suggested !== null
                    ? `Suggested: ${GRADE_NAMES[suggested]}, from the points you ticked. Press Enter to accept it, or pick any grade.`
                    : 'Tick the points you got to see a suggested grade, or pick any grade.'}
                </p>
              ) : null}
              {notDue && sched ? <p className="grade-prompt">This card is not due yet. Hard, Good or Easy keep its date, {dateLabel(sched.due)}. Again brings it back tomorrow.</p> : null}
            </div>
            <div className="replay">
              <button ref={replayBtn} type="button" className="btn ghost" aria-haspopup="dialog" onClick={() => setReplay(true)}>
                <Icon name="replay" size={16} /> Replay this step <span className="muted">(step {card.step}: {concept.stepTitles[card.step - 1] ?? ''})</span>
              </button>
            </div>
            <ReplayDialog open={replay} onClose={() => setReplay(false)} opener={replayBtn} concept={concept} step={card.step} cardId={card.id} theme={theme} />
          </>
        )}
      </section>
    </div>
  );
}

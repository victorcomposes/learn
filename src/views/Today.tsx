import { content, courseConcepts, courseOf, moduleOf, orderedConcepts } from '../content/content.ts';
import type { AppState } from '../state/model.ts';
import { addDays, continueLesson, dueCards, dueLabs, labStatus, lessonStatus, localDay, relearnPending, streak } from '../state/rules.ts';
import { Icon, Meter, Prose, dateLabel, plural } from '../components/bits.tsx';

export function dueSummary(cards: number, labs: number): string {
  if (!cards && !labs) return 'Nothing due';
  return [cards ? plural(cards, 'card') : '', labs ? plural(labs, 'lab') : ''].filter(Boolean).join(' and ') + ' due';
}

/** The line under the due count: it names only the kinds that are due. */
export function dueHint(cards: number, labs: number): string {
  const lab = labs === 1 ? 'the lab' : 'the labs';
  if (cards && labs) return `Cards first, then ${lab} to rebuild from memory.`;
  if (cards) return cards === 1 ? 'Recall the answer before you reveal it.' : 'Recall each answer before you reveal it.';
  if (labs) return labs === 1 ? 'Rebuild the lab from memory.' : 'Rebuild each lab from memory.';
  return '';
}

export function Today({ state }: { state: AppState }) {
  const now = Date.now();
  const cards = dueCards(orderedConcepts, state, now);
  const labs = dueLabs(orderedConcepts, state, now);
  const next = continueLesson(content, state);
  const relearn = orderedConcepts.filter((c) => lessonStatus(c, state) === 'relearn');
  const today = localDay(now);
  const days = streak(state.reviewDays, today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const learned = orderedConcepts.filter((c) => lessonStatus(c, state) === 'learned').length;
  const withLab = orderedConcepts.filter((c) => c.labTitle !== undefined);
  const labsDone = withLab.filter((c) => state.labs[c.id]?.passed).length;
  const inRotation = Object.keys(state.cards).length;
  const future = Object.values(state.cards).map((s) => s.due).concat(Object.values(state.labs).map((l) => l.schedule?.due ?? 0)).filter((d) => d > now);
  const nextDue = future.length ? Math.min(...future) : null;
  // a network lesson reports step 0 for its overview, which is not progress yet
  const progress = next && state.lessons[next.id]?.lastStep ? state.lessons[next.id] : undefined;

  return (
    <div className="page today">
      <header className="today-head">
        <h1 tabIndex={-1} className="page-title">Today</h1>
        <p className="muted">{new Date(now).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </header>

      <div className="today-grid">
        <section className={`tile review-tile${cards.length || labs.length ? ' has-due' : ''}`} aria-labelledby="due-h">
          <span className="eyebrow">Review</span>
          <h2 id="due-h" className="tile-big">{dueSummary(cards.length, labs.length)}</h2>
          {cards.length || labs.length ? (
            <>
              <p className="muted">{dueHint(cards.length, labs.length)}</p>
              <div className="row-actions"><a className="btn primary" href="#/review">Start review <Icon name="arrow" size={16} /></a></div>
              {labs.length ? (
                <ul className="mini-list">
                  {labs.map((c) => <li key={c.id}><a href={`#/labs/${c.id}`}>Lab: {c.labTitle}</a></li>)}
                </ul>
              ) : null}
            </>
          ) : (
            <>
              <p className="muted">{nextDue ? `Next review ${dateLabel(nextDue, now)}.` : 'Finish a lesson and take its quiz. Its cards then return here on a schedule.'}</p>
              {nextDue ? null : <div className="row-actions"><a className="btn" href="#/learn">Go to Learn</a></div>}
            </>
          )}
        </section>

        <section className="tile continue-tile" aria-labelledby="cont-h">
          <span className="eyebrow">{progress ? 'Continue' : next ? 'Start here' : 'Learn'}</span>
          {next ? (
            <>
              <h2 id="cont-h" className="tile-title">{next.title}</h2>
              <Prose text={next.why} className="muted tile-why" />
              <p className="small muted">{courseOf.get(next.id)?.title} · {moduleOf.get(next.id)?.title} · {progress ? `step ${progress.lastStep} of ${next.steps}` : plural(next.steps, 'step')}</p>
              <div className="row-actions"><a className="btn" href={`#/learn/${next.id}`}>{progress ? 'Continue' : 'Start'} the lesson</a></div>
            </>
          ) : (
            <>
              <h2 id="cont-h" className="tile-title">Every lesson learned</h2>
              <p className="muted">New lessons appear in the course as they are written.</p>
            </>
          )}
          <ul className="course-lines" aria-label="Courses">
            {content.courses.map((course) => {
              const lessons = courseConcepts(course);
              const done = lessons.filter((c) => lessonStatus(c, state) === 'learned').length;
              const open = lessons.find((c) => lessonStatus(c, state) !== 'learned');
              const planned = course.modules.reduce((n, m) => n + m.planned.length, 0);
              const body = (
                <>
                  <span className="cl-top"><b>{course.title}</b><span>{lessons.length ? `${done} of ${lessons.length} learned` : `${planned} planned`}</span></span>
                  {lessons.length ? <Meter value={done} max={lessons.length} label={`Lessons learned in ${course.title}`} /> : null}
                  {open ? <span className="cl-next">Next: {open.title}</span> : null}
                </>
              );
              return (
                <li key={course.id}>
                  {open ? <a className="cl" href={`#/learn/${open.id}`} aria-label={`${course.title}, ${done} of ${lessons.length} learned. Open ${open.title}`}>{body}</a> : <div className="cl">{body}</div>}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="tile relearn-tile" aria-labelledby="re-h">
          <span className="eyebrow">Re-learn</span>
          <h2 id="re-h" className="tile-title">{relearn.length ? plural(relearn.length, 'lesson') + ' to watch again' : 'Nothing to re-learn'}</h2>
          {relearn.length ? (
            <ul className="link-list">
              {relearn.map((c) => <li key={c.id}><a href={`#/learn/${c.id}`}><span><b>{c.title}</b><small>{plural(relearnPending(c, state).length, 'card')} to answer Good or Easy</small></span><Icon name="arrow" size={16} /></a></li>)}
            </ul>
          ) : <p className="muted">A lesson lands here when you answer Again on one of its cards, or give up on its lab.</p>}
        </section>

        <section className="tile streak-tile" aria-labelledby="streak-h">
          <span className="eyebrow">Streak</span>
          <h2 id="streak-h" className="tile-big">{plural(days, 'day')}</h2>
          <ol className="week" aria-label="Review days this week">
            {week.map((d) => {
              const on = state.reviewDays.includes(d);
              const label = new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
              return <li key={d} className={`${on ? 'on' : ''}${d === today ? ' today' : ''}`}><span className="wk-dot" aria-hidden="true" /><span className="wk-l">{label.slice(0, 2)}</span><span className="sr-only">{on ? 'reviewed' : 'no review'}</span></li>;
            })}
          </ol>
          <p className="muted small">{state.reviewDays.includes(today) ? 'You reviewed today.' : days ? 'Review today to keep it going.' : 'Review on a day to start a streak.'}</p>
        </section>

        <section className="tile progress-tile" aria-labelledby="prog-h">
          <span className="eyebrow">Progress</span>
          <h2 id="prog-h" className="tile-title">Your progress</h2>
          <dl className="stats">
            <div><dt>Lessons learned</dt><dd>{learned} of {orderedConcepts.length}</dd></div>
            <div><dt>Labs done</dt><dd>{labsDone} of {withLab.length}</dd></div>
            <div><dt>Cards in review</dt><dd>{inRotation}</dd></div>
            <div><dt>Labs in review</dt><dd>{withLab.filter((c) => labStatus(c, state, now) !== 'new' && state.labs[c.id]?.schedule).length}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}

import { conceptById, courseOf, groupByCourse } from '../content/content.ts';
import { TRACK_NAMES } from '../content/types.ts';
import { Icon, Inline, TrackLabel, plural } from '../components/bits.tsx';

export function Cheatsheets({ id }: { id: string | null }) {
  if (!id) {
    const groups = groupByCourse((c) => c.cheatsheet !== undefined);
    return (
      <div className="page">
        <h1 tabIndex={-1} className="page-title">Cheatsheets</h1>
        <p className="lede">One page per idea: the summary, the points that matter and the traps. Each one prints on a single sheet.</p>
        {groups.length === 0 ? <div className="empty">No cheatsheets yet.</div> : groups.map(({ course, concepts }) => (
          <section key={course.id} className="course-group" aria-labelledby={`cg-${course.id}`}>
            <h2 id={`cg-${course.id}`} className="group-h">{course.title}</h2>
            <ul className="sheet-grid">
              {concepts.map((c) => (
                <li key={c.id}>
                  <a className="tile sheet-tile" href={`#/cheatsheets/${c.id}`}>
                    <TrackLabel track={c.track} />
                    <span className="tile-title">{c.title}</span>
                    <span className="tile-sub"><Inline text={c.cheatsheet?.summary ?? ''} /></span>
                    <span className="tile-foot">{plural(c.cheatsheet?.points.length ?? 0, 'point')} · {plural(c.cheatsheet?.pitfalls.length ?? 0, 'pitfall')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }
  const c = conceptById.get(id);
  const sheet = c?.cheatsheet;
  if (!c || !sheet) {
    return (
      <div className="page narrow">
        <h1 tabIndex={-1} className="page-title">{c ? 'No cheatsheet for this lesson yet' : 'Cheatsheet not found'}</h1>
        <p><a href="#/cheatsheets">See all cheatsheets</a>.</p>
      </div>
    );
  }
  return (
    <article className="page narrow sheet">
      <div className="sheet-nav no-print">
        <a className="back" href="#/cheatsheets">Cheatsheets</a>
        <button type="button" className="btn" onClick={() => window.print()}><Icon name="print" size={16} /> Print</button>
      </div>
      <header className="sheet-head">
        <span className="eyebrow">{courseOf.get(c.id)?.title ? `${courseOf.get(c.id)?.title} · ` : ''}{TRACK_NAMES[c.track]} · Cheatsheet</span>
        <h1 tabIndex={-1} className="page-title">{c.title}</h1>
        <p className="sheet-summary"><Inline text={sheet.summary} /></p>
      </header>
      <section className="sheet-block">
        <h2>Key points</h2>
        <ul className="points">{sheet.points.map((p, i) => <li key={i}><Inline text={p} /></li>)}</ul>
      </section>
      <section className="sheet-block pitfalls">
        <h2>Pitfalls</h2>
        <ul className="points">{sheet.pitfalls.map((p, i) => <li key={i}><Inline text={p} /></li>)}</ul>
      </section>
      {c.sources.length ? (
        <section className="sheet-block sources">
          <h2>Sources</h2>
          <ul>{c.sources.map((u) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{u}</a></li>)}</ul>
        </section>
      ) : null}
      <div className="row-actions no-print">
        <a className="btn" href={`#/learn/${c.id}`}>Watch the lesson</a>
        <a className="btn" href={`#/review/${c.id}`}>Quiz me</a>
        {c.lab ? <a className="btn" href={`#/labs/${c.id}`}>Open the lab</a> : null}
      </div>
    </article>
  );
}

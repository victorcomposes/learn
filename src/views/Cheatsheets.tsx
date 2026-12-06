import { conceptById, courseOf, groupByCourse, moduleOf, useConcept } from '../content/content.ts';
import { Icon, Inline, LoadState, TrackLabel, plural } from '../components/bits.tsx';

export function Cheatsheets({ id }: { id: string | null }) {
  if (!id) {
    const groups = groupByCourse((c) => c.sheet !== undefined);
    return (
      <div className="page">
        <h1 tabIndex={-1} className="page-title">Cheatsheets</h1>
        <p className="lede">One page per idea: the summary, the points that matter and the traps. Each one prints on a single sheet.</p>
        {groups.length === 0 ? <div className="empty">No cheatsheets yet.</div> : groups.map(({ course, modules }) => (
          <section key={course.id} className="course-group" aria-labelledby={`cg-${course.id}`}>
            <h2 id={`cg-${course.id}`} className="group-h">{course.title}</h2>
            <div className="module-cols">
            {modules.map(({ module, concepts }) => (
              <section key={module.id} className="module-group" aria-labelledby={`mg-${module.id}`}>
                <h3 id={`mg-${module.id}`} className="module-h">{module.title}</h3>
                <ul className="sheet-grid">
                  {concepts.map((c) => (
                    <li key={c.id}>
                      <a className="tile sheet-tile" href={`#/cheatsheets/${c.id}`}>
                        <TrackLabel track={c.track} />
                        <span className="tile-title">{c.title}</span>
                        <span className="tile-sub"><Inline text={c.sheet?.summary ?? ''} /></span>
                        <span className="tile-foot">{plural(c.sheet?.points ?? 0, 'point')} · {plural(c.sheet?.pitfalls ?? 0, 'pitfall')}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            </div>
          </section>
        ))}
      </div>
    );
  }
  return <SheetPage id={id} />;
}

function SheetPage({ id }: { id: string }) {
  const meta = conceptById.get(id);
  const loaded = useConcept(id);
  if (!meta?.sheet) {
    return (
      <div className="page narrow">
        <h1 tabIndex={-1} className="page-title">{meta ? 'No cheatsheet for this lesson yet' : 'Cheatsheet not found'}</h1>
        <p><a href="#/cheatsheets">See all cheatsheets</a>.</p>
      </div>
    );
  }
  if (loaded.status !== 'ready') return <LoadState load={loaded} what="the cheatsheet" title={meta.title} />;
  const c = loaded.value;
  const sheet = c.cheatsheet;
  if (!sheet) return null;
  const course = courseOf.get(c.id);
  const module = moduleOf.get(c.id);
  return (
    <article className="page narrow sheet">
      <div className="sheet-nav no-print">
        <a className="back" href="#/cheatsheets">Cheatsheets</a>
        <button type="button" className="btn" onClick={() => window.print()}><Icon name="print" size={16} /> Print</button>
      </div>
      <header className="sheet-head">
        <span className="eyebrow">{[course?.title, module?.title, 'Cheatsheet'].filter(Boolean).join(' · ')}</span>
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

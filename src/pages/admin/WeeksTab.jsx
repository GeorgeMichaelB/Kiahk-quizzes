import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from './AdminApp.jsx';
import EnableSwitch from './EnableSwitch.jsx';

export const questionsOf = (week) =>
  week.sections.flatMap((s) => s.items.filter((i) => i.type === 'mcq' || i.type === 'tf' || i.type === 'audio'));
export const missingAnswer = (q) => q.type !== 'audio' && (q.correct === null || q.correct === undefined);

export default function WeeksTab() {
  const { content, reload } = useAdmin();
  useEffect(() => {
    reload().catch(() => {}); // fresh response counts
  }, [reload]);

  return (
    <div className="week-cards">
      {[1, 2, 3, 4].map((n) => {
        const week = content.weeks[n];
        const qs = questionsOf(week);
        const missing = qs.filter(missingAnswer).length;
        const count = content.responseCounts?.[n] || 0;
        return (
          <div key={n} className={`card week-card week-${n}`}>
            <h2>
              <span className="chip">Week {n}</span>
              <span dir="auto">{week.title}</span>
            </h2>
            <div className="stats">
              <span>❓ {qs.length} question{qs.length === 1 ? '' : 's'}</span>
              <span>📨 {count} response{count === 1 ? '' : 's'}</span>
            </div>
            {missing > 0 && <p className="warn">⚠ {missing} question{missing === 1 ? ' has' : 's have'} no correct answer marked</p>}
            {!content.classes.length && <p className="warn">⚠ Add class names before opening a week</p>}
            <div className="row">
              <EnableSwitch week={n} />
              <span className="spacer" />
              <Link className="btn small" to={`/admin/edit/${n}`}>✎ Edit quiz</Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

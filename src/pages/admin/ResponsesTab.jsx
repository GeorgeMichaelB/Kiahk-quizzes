import { Fragment, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api.js';

export default function ResponsesTab() {
  const [all, setAll] = useState(null);
  const [error, setError] = useState('');
  const [week, setWeek] = useState('');
  const [cls, setCls] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(() => new Set());

  useEffect(() => {
    api('/api/admin/responses').then(setAll).catch((e) => setError(e.message));
  }, []);

  const classes = useMemo(() => [...new Set((all || []).map((r) => r.className))].sort(), [all]);
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (all || []).filter(
      (r) => (!week || r.week === Number(week)) && (!cls || r.className === cls) && (!q || r.name.toLowerCase().includes(q))
    );
  }, [all, week, cls, search]);

  const qs = week ? '?week=' + week : '';
  const toggle = (id) =>
    setOpen((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <div className="card">
      <h2>Responses</h2>
      <p className="desc">Every submitted quiz is kept permanently — nothing here can be deleted. Tap a row to see the answers.</p>
      <div className="toolbar-row">
        <select className="select" value={week} onChange={(e) => setWeek(e.target.value)}>
          <option value="">All weeks</option>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>Week {n}</option>)}
        </select>
        <select className="select" value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="">All classes</option>
          {classes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input className="input" placeholder="Search name…" dir="auto" value={search} onChange={(e) => setSearch(e.target.value)} />
        <a className="btn small" href={'/api/admin/export.xlsx' + qs} download>⬇ Excel</a>
        <a className="btn small light" href={'/api/admin/export.csv' + qs} download>⬇ CSV</a>
      </div>

      {error ? <p className="empty">{error}</p>
        : !all ? <div className="spinner" />
        : !list.length ? <p className="empty">No responses yet.</p>
        : (
          <div className="table-wrap">
            <p className="desc">{list.length} response{list.length === 1 ? '' : 's'}</p>
            <table className="resp">
              <thead>
                <tr>{['Date', 'Week', 'Name', 'Class', 'Score', '%'].map((t) => <th key={t}>{t}</th>)}</tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <Fragment key={r.id}>
                    <tr className="r-row" onClick={() => toggle(r.id)}>
                      <td>{new Date(r.submittedAt).toLocaleString()}</td>
                      <td>Week {r.week}</td>
                      <td dir="auto">{r.name}</td>
                      <td dir="auto">{r.className}</td>
                      <td><b>{r.score}/{r.total}</b></td>
                      <td>{r.total ? Math.round((r.score / r.total) * 100) : 0}%</td>
                    </tr>
                    {open.has(r.id) && (
                      <tr className="detail">
                        <td colSpan={6}>
                          {r.answers.map((a, i) => (
                            <div key={a.qid} className="answer-line">
                              {a.type === 'audio' ? (
                                <>
                                  <span className="na">🎤</span>
                                  <div className="audio-resp">
                                    <span dir="auto">{i + 1}. {a.text}</span>
                                    {a.answer ? (
                                      <audio controls preload="none" className="resp-audio" src={'/uploads/' + a.answer} />
                                    ) : (
                                      <b className="muted"> (no recording)</b>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <span className={a.isCorrect ? 'ok' : 'no'}>{a.isCorrect ? '✓' : '✗'}</span>
                                  <span dir="auto">
                                    {i + 1}. {a.text} — <b>{a.answer || '(no answer)'}</b>
                                    {!a.isCorrect && a.correctAnswer ? ` (correct: ${a.correctAnswer})` : ''}
                                  </span>
                                </>
                              )}
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

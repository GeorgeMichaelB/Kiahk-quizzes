import { useCallback, useEffect, useState } from 'react';
import { api, send } from '../../lib/api.js';
import { toast } from '../../lib/toast.jsx';
import { useAdmin } from './AdminApp.jsx';

export default function BackupsTab() {
  const { reload } = useAdmin();
  const [backups, setBackups] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/api/admin/backups')
      .then((d) => setBackups(d.backups))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function backupNow() {
    try {
      await send('POST', '/api/admin/backups');
      toast('Backup saved ✓');
      load();
    } catch (e) {
      toast(e.message, true);
    }
  }

  async function restore(day) {
    const typed = prompt(
      `This replaces ALL quizzes, week switches and class names with the ones saved on ${day}.\n` +
        'Responses are NOT affected. A copy of the current quizzes is saved first.\n\nType RESTORE to continue:'
    );
    if (typed === null) return;
    try {
      await send('POST', `/api/admin/backups/${day}/restore-quizzes`, { confirm: typed.trim() });
      await reload();
      toast('Quizzes restored from ' + day);
    } catch (e) {
      toast(e.message, true);
    }
  }

  return (
    <div className="card">
      <h2>Daily backups 🛡️</h2>
      <p className="desc">
        A full copy of everything (quizzes, classes and every response) is saved automatically every hour into that day’s
        backup. The last 30 days are kept, one file per day. Responses are never deleted by the app.
        {'\n\n'}Tip: once a week, download the latest “Full backup” and keep it on your phone or Google Drive too.
      </p>
      <div className="toolbar-row">
        <button type="button" className="btn small" onClick={backupNow}>🛡️ Back up now</button>
      </div>
      {error ? <p className="empty">{error}</p>
        : !backups ? <div className="spinner" />
        : !backups.length ? <p className="empty">No backups yet.</p>
        : (
          <div className="table-wrap">
            <table className="resp">
              <thead>
                <tr>{['Day', 'Last updated', 'Size', ''].map((t) => <th key={t}>{t}</th>)}</tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.day}>
                    <td><b>{b.day}</b></td>
                    <td>{new Date(b.updatedAt).toLocaleString()}</td>
                    <td>{(b.size / 1024).toFixed(1)} KB</td>
                    <td>
                      <div className="toolbar-row">
                        <a className="btn small" href={`/api/admin/backups/${b.day}/xlsx`} download>⬇ Responses (Excel)</a>
                        <a className="btn small light" href={`/api/admin/backups/${b.day}`} download>⬇ Full backup</a>
                        <button type="button" className="btn small light" onClick={() => restore(b.day)}>↺ Restore quizzes</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

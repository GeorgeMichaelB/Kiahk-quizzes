import { useState } from 'react';
import { useAdmin } from './AdminApp.jsx';
import { send } from '../../lib/api.js';
import { toast } from '../../lib/toast.jsx';

/** Add / remove class names (shared by all four weeks). */
export function ClassEditor() {
  const { content, setContent } = useAdmin();
  const [name, setName] = useState('');

  async function save(next) {
    try {
      const classes = await send('PUT', '/api/admin/classes', { classes: next });
      setContent((c) => ({ ...c, classes }));
    } catch (err) {
      toast(err.message, true);
    }
  }

  function add(e) {
    e.preventDefault();
    const v = name.trim();
    if (!v) return;
    if (content.classes.includes(v)) return toast('That class is already there.', true);
    setName('');
    save([...content.classes, v]);
  }

  return (
    <div>
      <div className="chips">
        {content.classes.length === 0 && <span className="desc">No classes yet.</span>}
        {content.classes.map((c) => (
          <span key={c} className="class-chip">
            <span dir="auto">{c}</span>
            <button
              type="button" title="Remove" aria-label={'Remove ' + c}
              onClick={() => {
                if (confirm(`Remove the class "${c}"? Old responses keep their class name.`)) save(content.classes.filter((x) => x !== c));
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <form className="inline-form" onSubmit={add}>
        <input className="input" placeholder="New class name, e.g. Grade 5 · خامسة ابتدائي" maxLength={100} dir="auto"
          value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn small" type="submit">+ Add</button>
      </form>
    </div>
  );
}

export default function ClassesTab() {
  return (
    <div className="card">
      <h2>Class names · الفصول</h2>
      <p className="desc">These appear in the first (info) section of every week. Each student must pick one before starting.</p>
      <ClassEditor />
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { send } from '../../lib/api.js';
import { Star } from '../../components/Art.jsx';

export default function Login({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await send('POST', '/api/admin/login', { username, password });
      onSignedIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="login-box">
        <div className="login-art"><Star /></div>
        <div className="card">
          <h1>Admin sign in</h1>
          <form onSubmit={submit}>
            <label className="field" htmlFor="u">Username</label>
            <input id="u" className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus
              value={username} onChange={(e) => setUsername(e.target.value)} />
            <label className="field" htmlFor="p">Password</label>
            <input id="p" className="input" type="password" autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="field-error">{error}</p>}
            <div className="nav-row">
              <Link className="back-link dark" to="/">‹ Home</Link>
              <button className="btn" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in ★'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

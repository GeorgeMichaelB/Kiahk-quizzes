/* Admin area: sign-in gate, top bar, tabs and the quiz builder. */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Route, Routes, Link } from 'react-router-dom';
import { api, send, setUnauthorizedHandler } from '../../lib/api.js';
import { Star } from '../../components/Art.jsx';
import Login from './Login.jsx';
import WeeksTab from './WeeksTab.jsx';
import ClassesTab from './ClassesTab.jsx';
import ResponsesTab from './ResponsesTab.jsx';
import BackupsTab from './BackupsTab.jsx';
import Builder from './Builder.jsx';

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

export default function AdminApp() {
  const [status, setStatus] = useState('checking'); // checking | login | in
  const [content, setContent] = useState(null);

  const reload = useCallback(async () => {
    const c = await api('/api/admin/content');
    setContent(c);
    return c;
  }, []);

  useEffect(() => {
    document.body.className = '';
    setUnauthorizedHandler(() => setStatus('login'));
    api('/api/admin/me')
      .then((me) => setStatus(me.admin ? 'in' : 'login'))
      .catch(() => setStatus('login'));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (status === 'in') reload().catch(() => {});
  }, [status, reload]);

  const logout = async () => {
    await send('POST', '/api/admin/logout').catch(() => {});
    setContent(null);
    setStatus('login');
  };

  if (status === 'checking') return <div className="spinner" />;
  if (status === 'login') return <Login onSignedIn={() => setStatus('in')} />;
  if (!content) return <div className="spinner" />;

  return (
    <AdminContext.Provider value={{ content, setContent, reload, logout }}>
      <Routes>
        <Route path="edit/:week" element={<Builder />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </AdminContext.Provider>
  );
}

export function AdminBar() {
  const { logout } = useAdmin();
  return (
    <div className="admin-bar">
      <span className="mini-star"><Star /></span>
      <span className="brand">Kiahk Quizzes · Admin</span>
      <span className="spacer" />
      <Link className="back-link" to="/" target="_blank">Open site ↗</Link>
      <button type="button" className="back-link" onClick={logout}>Sign out</button>
    </div>
  );
}

const TABS = [
  ['', '🎄 Weeks'],
  ['classes', '🎓 Classes'],
  ['responses', '📋 Responses'],
  ['backups', '🛡️ Backups'],
];

function Dashboard() {
  return (
    <div className="admin-page">
      <AdminBar />
      <nav className="tabs">
        {TABS.map(([path, label]) => (
          <NavLink key={path} to={'/admin' + (path ? '/' + path : '')} end className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<WeeksTab />} />
        <Route path="classes" element={<ClassesTab />} />
        <Route path="responses" element={<ResponsesTab />} />
        <Route path="backups" element={<BackupsTab />} />
        <Route path="*" element={<WeeksTab />} />
      </Routes>
    </div>
  );
}

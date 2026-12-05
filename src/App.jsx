import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sky from './components/Sky.jsx';
import { LightString } from './components/Festive.jsx';
import { Toaster } from './lib/toast.jsx';
import Home from './pages/Home.jsx';
import Quiz from './pages/Quiz.jsx';
import AdminApp from './pages/admin/AdminApp.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Sky />
      <LightString />
      <main className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/week/:week" element={<Quiz />} />
          <Route path="/admin/*" element={<AdminApp />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toaster />
    </BrowserRouter>
  );
}

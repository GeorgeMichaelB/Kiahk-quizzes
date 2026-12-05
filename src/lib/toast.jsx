/* Small pop-up messages at the bottom of the screen. */
import { useEffect, useState } from 'react';

const listeners = new Set();

export function toast(message, isError = false) {
  listeners.forEach((fn) => fn({ message, isError, id: Date.now() + Math.random() }));
}

export function Toaster() {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    const show = (t) => setCurrent(t);
    listeners.add(show);
    return () => listeners.delete(show);
  }, []);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), 3500);
    return () => clearTimeout(timer);
  }, [current]);
  if (!current) return null;
  return (
    <div key={current.id} className={'toast' + (current.isError ? ' error' : '')} role="status">
      {current.message}
    </div>
  );
}

export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#ef4444', '#ffcf33', '#22c55e', '#5b8cff', '#a78bfa', '#4fc3a1', '#ff8a1f'];
  for (let i = 0; i < 110; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.8 + 's';
    p.style.setProperty('--dx', (Math.random() * 200 - 100).toFixed(0) + 'px');
    p.style.setProperty('--rot', (Math.random() * 1080).toFixed(0) + 'deg');
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4200);
}

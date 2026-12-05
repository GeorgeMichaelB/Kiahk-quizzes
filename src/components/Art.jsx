/* Soft 3D "clay" Christmas objects, drawn in SVG (each 120×120). */
import { useId } from 'react';

const useGid = () => 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');

export function starPoints(cx, cy, R, r, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rad = i % 2 ? r : R;
    pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
  }
  return pts.join(' ');
}

const Svg = ({ className, children }) => (
  <svg className={'clay ' + (className || '')} viewBox="0 0 120 120" aria-hidden="true">
    {children}
  </svg>
);

export function Star({ className }) {
  const g = useGid();
  return (
    <Svg className={className}>
      <defs>
        <radialGradient id={g} cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff9d6" />
          <stop offset="0.35" stopColor="#ffd84a" />
          <stop offset="1" stopColor="#f5a000" />
        </radialGradient>
      </defs>
      <polygon points={starPoints(60, 67, 50, 23)} fill="#e08a00" stroke="#e08a00" strokeWidth="12" strokeLinejoin="round" />
      <polygon points={starPoints(60, 62, 50, 23)} fill={`url(#${g})`} stroke={`url(#${g})`} strokeWidth="12" strokeLinejoin="round" />
      <ellipse cx="44" cy="42" rx="11" ry="6" fill="#fff" opacity="0.7" transform="rotate(-35 44 42)" />
      <circle cx="62" cy="34" r="3" fill="#fff" opacity="0.6" />
    </Svg>
  );
}

export function Gift({ className }) {
  const a = useGid() + 'a';
  const b = a + 'b';
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id={a} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6b6b" /><stop offset="1" stopColor="#d92b2b" /></linearGradient>
        <linearGradient id={b} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5fe08a" /><stop offset="1" stopColor="#1fa64f" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="108" rx="40" ry="7" fill="#000" opacity="0.10" />
      <rect x="22" y="52" width="76" height="54" rx="10" fill={`url(#${a})`} />
      <rect x="22" y="52" width="76" height="12" fill="#b91c1c" opacity="0.35" />
      <rect x="16" y="40" width="88" height="20" rx="8" fill="#ff7a7a" />
      <rect x="52" y="40" width="16" height="66" rx="3" fill={`url(#${b})`} />
      <path d="M60 40 C40 18 22 30 34 40 C40 45 52 42 60 40Z" fill={`url(#${b})`} />
      <path d="M60 40 C80 18 98 30 86 40 C80 45 68 42 60 40Z" fill={`url(#${b})`} />
      <circle cx="60" cy="40" r="7" fill="#22b357" />
      <ellipse cx="34" cy="46" rx="9" ry="3.5" fill="#fff" opacity="0.55" />
      <ellipse cx="32" cy="72" rx="4" ry="12" fill="#fff" opacity="0.25" />
    </Svg>
  );
}

export function Bell({ className }) {
  const a = useGid();
  return (
    <Svg className={className}>
      <defs>
        <radialGradient id={a} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fff3b0" /><stop offset="0.4" stopColor="#ffcf33" /><stop offset="1" stopColor="#e59400" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="110" rx="36" ry="6" fill="#000" opacity="0.10" />
      <circle cx="60" cy="100" r="9" fill="#e53935" />
      <path d="M60 22 C36 22 30 46 30 66 C30 82 22 88 18 94 L102 94 C98 88 90 82 90 66 C90 46 84 22 60 22Z" fill={`url(#${a})`} />
      <rect x="16" y="88" width="88" height="12" rx="6" fill="#f0a500" />
      <rect x="16" y="88" width="88" height="5" rx="2.5" fill="#ffe08a" />
      <path d="M60 22 C50 6 30 10 34 22 C44 24 52 24 60 22Z" fill="#22b357" />
      <path d="M60 22 C70 6 90 10 86 22 C76 24 68 24 60 22Z" fill="#1d9a4b" />
      <circle cx="55" cy="18" r="5" fill="#e53935" />
      <circle cx="64" cy="16" r="5" fill="#ff5252" />
      <ellipse cx="44" cy="48" rx="6" ry="14" fill="#fff" opacity="0.5" transform="rotate(15 44 48)" />
    </Svg>
  );
}

export function Ornament({ className }) {
  const a = useGid();
  return (
    <Svg className={className}>
      <defs>
        <radialGradient id={a} cx="35%" cy="32%" r="75%"><stop offset="0" stopColor="#b9d4ff" /><stop offset="0.45" stopColor="#5b8cff" /><stop offset="1" stopColor="#3550d6" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="112" rx="32" ry="5" fill="#000" opacity="0.10" />
      <circle cx="60" cy="18" r="6" fill="none" stroke="#d9a400" strokeWidth="3" />
      <rect x="49" y="22" width="22" height="13" rx="4" fill="#ffcf33" />
      <rect x="49" y="22" width="22" height="4" rx="2" fill="#fff3b0" />
      <circle cx="60" cy="70" r="38" fill={`url(#${a})`} />
      <path d="M23 66 Q32 58 41 66 T60 66 T79 66 T97 66 L97 76 Q88 68 79 76 T60 76 T41 76 T23 76Z" fill="#fff" opacity="0.9" />
      <circle cx="41" cy="88" r="3" fill="#ffcf33" />
      <circle cx="60" cy="92" r="3" fill="#ffcf33" />
      <circle cx="79" cy="88" r="3" fill="#ffcf33" />
      <ellipse cx="45" cy="48" rx="10" ry="6" fill="#fff" opacity="0.6" transform="rotate(-30 45 48)" />
    </Svg>
  );
}

export function Stocking({ className }) {
  const a = useGid();
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id={a} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6b6b" /><stop offset="1" stopColor="#d32f2f" /></linearGradient>
      </defs>
      <ellipse cx="56" cy="110" rx="36" ry="6" fill="#000" opacity="0.10" />
      <path d="M40 34 L76 34 L76 70 C76 74 78 76 82 78 L94 84 C104 90 100 106 88 106 L52 106 C38 106 34 96 38 86 L40 80Z" fill={`url(#${a})`} />
      <path d="M82 78 L94 84 C104 90 100 106 88 106 L80 106 C88 100 88 88 82 78Z" fill="#22b357" />
      <path d="M40 86 C36 96 40 106 52 106 L58 106 C48 102 46 94 48 86Z" fill="#22b357" />
      <rect x="34" y="18" width="48" height="20" rx="10" fill="#fff" />
      <rect x="34" y="30" width="48" height="8" rx="4" fill="#dfe8f2" />
      <circle cx="58" cy="56" r="3" fill="#fff" />
      <circle cx="50" cy="70" r="3" fill="#fff" />
      <circle cx="64" cy="76" r="3" fill="#fff" />
      <ellipse cx="48" cy="48" rx="4" ry="10" fill="#fff" opacity="0.3" />
    </Svg>
  );
}

/** The clay object for each week: 1 gift, 2 bell, 3 ornament, 4 stocking. */
export const WEEK_ART = [Gift, Bell, Ornament, Stocking];
export function WeekArt({ week, className }) {
  const Comp = WEEK_ART[week - 1] || Gift;
  return <Comp className={className} />;
}

export const AR_WEEK = ['الأسبوع الأول', 'الأسبوع الثاني', 'الأسبوع الثالث', 'الأسبوع الرابع'];

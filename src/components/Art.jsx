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

export function bethlehemPoints(cx = 60, cy = 50, scale = 1) {
  // 8-pointed Star of Bethlehem: medium top, wide sides, long bottom ray, shorter diagonals.
  const radii = [44, 13, 31, 13, 46, 13, 31, 13, 64, 13, 31, 13, 46, 13, 31, 13];
  return radii
    .map((rad, i) => {
      const a = (Math.PI / 8) * i - Math.PI / 2;
      const r = rad * scale;
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    })
    .join(' ');
}

function sparklePoints(cx, cy, r) {
  const ir = r * 0.24;
  return `${cx},${cy - r} ${cx + ir},${cy - ir} ${cx + r},${cy} ${cx + ir},${cy + ir} ${cx},${cy + r} ${cx - ir},${cy + ir} ${cx - r},${cy} ${cx - ir},${cy - ir}`;
}

const Svg = ({ className, children, viewBox = '0 0 120 120', ...rest }) => (
  <svg className={'clay ' + (className || '')} viewBox={viewBox} aria-hidden="true" {...rest}>
    {children}
  </svg>
);

export function Star({ className, ...rest }) {
  const g = useGid();
  const front = bethlehemPoints(60, 50, 1);
  const back = bethlehemPoints(60, 52.5, 1);
  return (
    <Svg className={className} {...rest}>
      <defs>
        <radialGradient id={g + 'h'} cx="50%" cy="46%" r="50%">
          <stop offset="0" stopColor="#fff9cc" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#ffe46b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffe46b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={g} cx="50%" cy="45%" r="58%">
          <stop offset="0" stopColor="#fffef4" />
          <stop offset="0.28" stopColor="#ffec66" />
          <stop offset="0.68" stopColor="#ffd426" />
          <stop offset="1" stopColor="#ffb700" />
        </radialGradient>
        <radialGradient id={g + 'c'} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="50" r="54" fill={`url(#${g}h)`} />
      <polygon points={back} fill="#f2a900" opacity="0.85" />
      <polygon points={front} fill={`url(#${g})`} />
      <circle cx="60" cy="50" r="15" fill={`url(#${g}c)`} />
      <polygon points={sparklePoints(27, 22, 5.5)} fill="#fff" opacity="0.92" />
      <polygon points={sparklePoints(93, 23, 4.8)} fill="#fff" opacity="0.92" />
      <polygon points={sparklePoints(25, 76, 4.2)} fill="#fff" opacity="0.85" />
      <polygon points={sparklePoints(94, 75, 5)} fill="#fff" opacity="0.88" />
    </Svg>
  );
}

export function Gift({ className, ...rest }) {
  const a = useGid() + 'a';
  const b = a + 'b';
  return (
    <Svg className={className} {...rest}>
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

export function Bell({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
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

export function Ornament({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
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

export function Stocking({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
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

/* ---------------- characters & extras ---------------- */

export function Santa({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
      <defs>
        <linearGradient id={a + 'r'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6b6b" /><stop offset="1" stopColor="#d32f2f" /></linearGradient>
        <radialGradient id={a + 's'} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#d9a06a" /><stop offset="1" stopColor="#8a5428" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="114" rx="36" ry="5" fill="#000" opacity="0.10" />
      {/* sack */}
      <ellipse cx="90" cy="86" rx="20" ry="23" fill={`url(#${a}s)`} />
      <path d="M82 64 Q90 58 98 64 L94 68 Q90 66 86 68Z" fill="#7a4520" />
      <rect x="78" y="74" width="9" height="9" rx="2" fill="#22b357" transform="rotate(-12 82 78)" />
      <rect x="92" y="78" width="8" height="8" rx="2" fill="#ffcf33" transform="rotate(10 96 82)" />
      {/* boots */}
      <rect x="42" y="100" width="15" height="12" rx="5" fill="#2b2b33" />
      <rect x="63" y="100" width="15" height="12" rx="5" fill="#2b2b33" />
      {/* body */}
      <rect x="34" y="62" width="52" height="44" rx="20" fill={`url(#${a}r)`} />
      <rect x="34" y="97" width="52" height="9" rx="4.5" fill="#fff" />
      <rect x="56" y="64" width="8" height="34" rx="3" fill="#fff" />
      <rect x="34" y="83" width="52" height="7" fill="#2b2b33" />
      <rect x="53.5" y="81" width="13" height="11" rx="2.5" fill="none" stroke="#ffcf33" strokeWidth="2.6" />
      {/* left arm */}
      <ellipse cx="35" cy="78" rx="7" ry="13" fill="#e53935" transform="rotate(12 35 78)" />
      <circle cx="32" cy="91" r="5.5" fill="#fff" />
      {/* waving arm */}
      <g className="wave">
        <ellipse cx="88" cy="58" rx="7" ry="13" fill="#e53935" transform="rotate(40 88 58)" />
        <rect x="91" y="44" width="10" height="5" rx="2.5" fill="#fff" transform="rotate(40 96 46)" />
        <circle cx="98" cy="42" r="5.5" fill="#fff" />
      </g>
      {/* head */}
      <circle cx="60" cy="45" r="15" fill="#ffd7b5" />
      <path d="M42 45 Q42 74 60 76 Q78 74 78 45 Q70 54 60 54 Q50 54 42 45Z" fill="#fff" />
      <ellipse cx="54.5" cy="52" rx="6" ry="3" fill="#fff" />
      <ellipse cx="65.5" cy="52" rx="6" ry="3" fill="#fff" />
      <circle cx="60" cy="49" r="3.2" fill="#f4a582" />
      <circle cx="54" cy="42" r="1.9" fill="#2b2b33" />
      <circle cx="66" cy="42" r="1.9" fill="#2b2b33" />
      <circle cx="50" cy="47" r="3" fill="#ff8a8a" opacity="0.55" />
      <circle cx="70" cy="47" r="3" fill="#ff8a8a" opacity="0.55" />
      {/* hat */}
      <path d="M44 34 C46 16 66 8 80 18 C86 22 89 29 91 37 L85 37 C83 31 79 27 75 28 C78 31 77 34 76 34Z" fill={`url(#${a}r)`} />
      <rect x="42" y="30" width="37" height="9" rx="4.5" fill="#fff" />
      <circle cx="90" cy="39" r="5.5" fill="#fff" />
      <ellipse cx="52" cy="22" rx="5" ry="2.5" fill="#fff" opacity="0.35" transform="rotate(-30 52 22)" />
    </Svg>
  );
}

export function Reindeer({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
      <defs>
        <radialGradient id={a} cx="40%" cy="35%" r="80%"><stop offset="0" stopColor="#d6a275" /><stop offset="1" stopColor="#9a6236" /></radialGradient>
      </defs>
      <ellipse cx="62" cy="112" rx="34" ry="5" fill="#000" opacity="0.10" />
      {/* legs */}
      <rect x="42" y="78" width="8" height="30" rx="4" fill="#8a5428" />
      <rect x="54" y="80" width="8" height="28" rx="4" fill="#7a4520" />
      <rect x="74" y="80" width="8" height="28" rx="4" fill="#8a5428" />
      <rect x="86" y="78" width="8" height="30" rx="4" fill="#7a4520" />
      <rect x="41" y="104" width="10" height="5" rx="2" fill="#3b2a20" />
      <rect x="85" y="104" width="10" height="5" rx="2" fill="#3b2a20" />
      {/* body */}
      <ellipse cx="68" cy="72" rx="32" ry="18" fill={`url(#${a})`} />
      <ellipse cx="66" cy="78" rx="18" ry="8" fill="#f1d2b0" opacity="0.8" />
      <circle cx="100" cy="64" r="5" fill="#fff" />
      {/* neck + head */}
      <path d="M38 70 Q34 52 40 40 L52 44 Q48 58 54 70Z" fill={`url(#${a})`} />
      <ellipse cx="38" cy="38" rx="14" ry="11" fill={`url(#${a})`} />
      <ellipse cx="26" cy="44" rx="9" ry="7" fill="#e7c09a" />
      <circle className="nose" cx="19" cy="43" r="5" fill="#ff3b3b" />
      <circle cx="17.5" cy="41.5" r="1.6" fill="#fff" opacity="0.8" />
      <circle cx="36" cy="34" r="2.2" fill="#2b2b33" />
      <circle cx="36.8" cy="33.2" r="0.7" fill="#fff" />
      <ellipse cx="50" cy="30" rx="7" ry="3.5" fill="#b27a4a" transform="rotate(-25 50 30)" />
      {/* antlers */}
      <g stroke="#c99a5b" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M42 28 L46 12 M45 17 L53 12 M44 22 L38 14" />
        <path d="M34 28 L28 12 M30 17 L22 13 M31 22 L36 15" />
      </g>
      {/* collar + bell */}
      <path d="M40 54 Q47 60 55 56" stroke="#e53935" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="61" r="4" fill="#ffcf33" />
    </Svg>
  );
}

export function Snowman({ className, ...rest }) {
  const a = useGid();
  return (
    <Svg className={className} {...rest}>
      <defs>
        <radialGradient id={a} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.7" stopColor="#f1f5fb" /><stop offset="1" stopColor="#c9d8ea" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="114" rx="32" ry="5" fill="#000" opacity="0.10" />
      <circle cx="60" cy="88" r="25" fill={`url(#${a})`} />
      <circle cx="60" cy="56" r="18" fill={`url(#${a})`} />
      <circle cx="60" cy="30" r="14" fill={`url(#${a})`} />
      <g stroke="#7a4520" strokeWidth="3" strokeLinecap="round">
        <path d="M43 54 L24 44 M28 46 L24 38" />
        <path d="M77 54 L96 44 M92 46 L98 40" />
      </g>
      <rect x="46" y="4" width="28" height="15" rx="3" fill="#2b2b33" />
      <rect x="40" y="16" width="40" height="5" rx="2.5" fill="#2b2b33" />
      <rect x="46" y="12" width="28" height="4" fill="#e53935" />
      <circle cx="55" cy="28" r="2" fill="#2b2b33" />
      <circle cx="65" cy="28" r="2" fill="#2b2b33" />
      <path d="M60 32 L74 35 L60 36Z" fill="#ff8a1f" />
      <path d="M53 38 Q60 42 67 38" stroke="#2b2b33" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M45 43 Q60 50 75 43 L75 49 Q60 56 45 49Z" fill="#e53935" />
      <rect x="64" y="46" width="8" height="18" rx="3" fill="#e53935" transform="rotate(10 68 55)" />
      <path d="M48 45 L52 48 M58 47 L62 49 M68 46 L72 45" stroke="#22b357" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="60" cy="60" r="2.4" fill="#2b2b33" />
      <circle cx="60" cy="70" r="2.4" fill="#2b2b33" />
      <circle cx="60" cy="84" r="2.6" fill="#2b2b33" />
    </Svg>
  );
}

const TREE_LIGHTS = ['#ff3b3b', '#ffcf33', '#3b82f6', '#ff6bd6', '#ffffff', '#a855f7'];

/** A decorated Christmas tree with blinking lights. Renders as an SVG <g> placed at (x, y) bottom-centre. */
export function DecoTreeGroup({ x, y, s = 1 }) {
  const lights = [
    [52, 38], [66, 46], [44, 58], [60, 62], [76, 66], [36, 80], [52, 84], [70, 86], [86, 84], [60, 40],
  ];
  return (
    <g transform={`translate(${x - 60 * s * 0.5} ${y - 120 * s * 0.5}) scale(${s * 0.5})`}>
      <ellipse cx="60" cy="114" rx="38" ry="5" fill="#000" opacity="0.10" />
      <rect x="53" y="98" width="14" height="14" rx="3" fill="#8a5428" />
      <path d="M60 18 L26 62 L94 62Z" fill="#2fbf71" stroke="#2fbf71" strokeWidth="6" strokeLinejoin="round" />
      <path d="M60 36 L18 86 L102 86Z" fill="#22a85f" stroke="#22a85f" strokeWidth="6" strokeLinejoin="round" />
      <path d="M60 56 L12 104 L108 104Z" fill="#1b9350" stroke="#1b9350" strokeWidth="6" strokeLinejoin="round" />
      <path d="M34 56 Q60 66 82 52 M26 80 Q60 92 92 76 M22 100 Q60 108 98 96" stroke="#fff" strokeWidth="2.2" fill="none" opacity="0.8" />
      {lights.map(([lx, ly], i) => (
        <circle key={i} className={'tree-light d' + (i % 4)} cx={lx} cy={ly + 14} r="4" fill={TREE_LIGHTS[i % TREE_LIGHTS.length]} />
      ))}
      <polygon points={bethlehemPoints(60, 12, 0.24)} fill="#ffe44a" />
    </g>
  );
}

export function XmasTree({ className, ...rest }) {
  return (
    <Svg className={className} {...rest}>
      <DecoTreeGroup x={60} y={120} s={2} />
    </Svg>
  );
}

export function CandyCaneGroup({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 L0 -22 Q0 -30 7 -30 Q14 -30 14 -23" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M0 0 L0 -22 Q0 -30 7 -30 Q14 -30 14 -23" stroke="#ef3b36" strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="4 4" />
    </g>
  );
}

export function Holly({ className, ...rest }) {
  return (
    <Svg className={className} viewBox="0 0 60 40" {...rest}>
      <path d="M30 22 C22 8 8 10 4 16 C10 16 12 22 8 26 C16 24 22 30 30 22Z" fill="#22b357" />
      <path d="M30 22 C38 8 52 10 56 16 C50 16 48 22 52 26 C44 24 38 30 30 22Z" fill="#1d9a4b" />
      <circle cx="26" cy="24" r="5" fill="#e53935" />
      <circle cx="34" cy="25" r="5" fill="#ff5252" />
      <circle cx="30" cy="18" r="5" fill="#d32f2f" />
      <circle cx="28.5" cy="16.5" r="1.5" fill="#fff" opacity="0.7" />
    </Svg>
  );
}

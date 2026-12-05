/* Festive extras: lights garland, flying sleigh, snowy ground, Christmas countdown. */
import { useEffect, useState } from 'react';
import { Reindeer } from './Art.jsx';

const BULB_COLORS = ['#ff3b3b', '#ffcf33', '#22c55e', '#3b82f6', '#ff6bd6', '#ff8a1f', '#a855f7', '#14b8a6'];

/** A garland of coloured bulbs hanging in scallops across the top of the page. */
export function LightString({ count = 18, scallops = 3 }) {
  const bulbs = Array.from({ length: count }, (_, i) => {
    const f = (i + 0.5) / count; // 0..1 along the width
    const local = (f * scallops) % 1; // position inside one scallop
    const sag = Math.sin(local * Math.PI); // 0 at pins, 1 in the middle
    return { left: f * 100, top: 8 + sag * 22, color: BULB_COLORS[i % BULB_COLORS.length], delay: (i % 4) * 0.35 };
  });
  let d = 'M0,8';
  for (let k = 0; k < scallops; k++) {
    const x0 = (k / scallops) * 1000;
    const x1 = ((k + 1) / scallops) * 1000;
    d += ` Q${(x0 + x1) / 2},${8 + 44} ${x1},8`;
  }
  return (
    <div className="light-string" aria-hidden="true">
      <svg viewBox="0 0 1000 60" preserveAspectRatio="none">
        <path d={d} fill="none" stroke="#1f5c3a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      {bulbs.map((b, i) => (
        <span
          key={i}
          className="bulb"
          style={{ left: b.left + '%', top: b.top + 'px', '--c': b.color, animationDelay: b.delay + 's' }}
        />
      ))}
    </div>
  );
}

/** Santa's sleigh with two reindeer, flying across the sky now and then. */
export function SleighFlyover() {
  return (
    <div className="sleigh-fly" aria-hidden="true">
      <svg viewBox="0 0 320 110" className="sleigh-svg">
        {/* sparkle trail */}
        <g className="trail">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={250 + i * 12} cy={70 + (i % 2) * 8} r={3 - i * 0.35} fill={['#ffcf33', '#fff', '#ff6bd6'][i % 3]} />
          ))}
        </g>
        <Reindeer x="0" y="10" width="78" height="78" />
        <Reindeer x="70" y="18" width="78" height="78" />
        {/* reins */}
        <path d="M30 62 Q90 66 160 60 L190 58" stroke="#e53935" strokeWidth="2" fill="none" />
        {/* sleigh */}
        <path d="M170 92 L250 92 Q262 92 262 80 L262 58 L246 58 L240 74 L178 74 Q168 74 168 84Z" fill="#e53935" />
        <path d="M160 98 L256 98 Q270 98 272 86" stroke="#ffcf33" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M176 74 L240 74" stroke="#ffcf33" strokeWidth="3" />
        {/* Santa sitting */}
        <rect x="196" y="44" width="34" height="32" rx="12" fill="#e53935" />
        <rect x="209" y="46" width="6" height="28" rx="2" fill="#fff" />
        <circle cx="213" cy="36" r="11" fill="#ffd7b5" />
        <path d="M201 36 Q201 56 213 57 Q225 56 225 36 Q219 42 213 42 Q207 42 201 36Z" fill="#fff" />
        <circle cx="213" cy="39" r="2.4" fill="#f4a582" />
        <path d="M202 28 C204 14 220 12 228 22 L232 30 L224 28 Z" fill="#e53935" />
        <rect x="200" y="25" width="26" height="6" rx="3" fill="#fff" />
        <circle cx="233" cy="31" r="4" fill="#fff" />
        {/* gift sack */}
        <circle cx="246" cy="50" r="12" fill="#b07a45" />
        <rect x="240" y="34" width="10" height="10" rx="2" fill="#22b357" />
        <rect x="250" y="36" width="9" height="9" rx="2" fill="#ffcf33" />
      </svg>
    </div>
  );
}

/** White snowy hills along the bottom of the screen. */
export function SnowGround() {
  return (
    <div className="snow-ground" aria-hidden="true">
      <svg viewBox="0 0 1000 120" preserveAspectRatio="none">
        <path d="M0,70 C120,30 240,40 360,62 C480,84 560,36 700,44 C820,50 900,80 1000,56 L1000,120 L0,120Z" fill="#e8f2fb" />
        <path d="M0,92 C140,62 260,76 400,88 C540,100 640,66 780,72 C880,76 940,94 1000,84 L1000,120 L0,120Z" fill="#fff" />
      </svg>
    </div>
  );
}

/** Days until Coptic Christmas (7 January). */
function daysToChristmas(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(now.getFullYear(), 0, 7);
  if (today > target) target = new Date(now.getFullYear() + 1, 0, 7);
  return Math.round((target - today) / 86400000);
}

export function Countdown() {
  const [days, setDays] = useState(() => daysToChristmas());
  useEffect(() => {
    const t = setInterval(() => setDays(daysToChristmas()), 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="countdown">
      {days === 0 ? (
        <>🎉 Merry Christmas! · <span lang="ar">عيد ميلاد مجيد</span></>
      ) : (
        <>
          🎄 <b>{days}</b> {days === 1 ? 'day' : 'days'} to Christmas · <span lang="ar">باقي {days} يوم على العيد</span>
        </>
      )}
    </div>
  );
}

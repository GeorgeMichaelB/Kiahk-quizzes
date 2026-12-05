/* The snowy winding road: Week 1 at the bottom → the Star of Bethlehem at the top. */
import { Link } from 'react-router-dom';
import { Star, WeekArt } from './Art.jsx';
import { LockIcon } from './Icons.jsx';

/** Stop positions inside the 360×660 map. */
export const STOPS = [
  { x: 84, y: 580 },
  { x: 276, y: 470 },
  { x: 84, y: 360 },
  { x: 276, y: 250 },
];
const STAR_AT = { x: 180, y: 78 };

const TREES = [
  [250, 610, 1.1], [300, 580, 0.8], [330, 625, 1], [200, 625, 0.7], [140, 640, 0.9],
  [40, 490, 1], [90, 505, 0.75], [140, 490, 0.85], [40, 430, 0.7], [200, 470, 0.6],
  [300, 380, 1.1], [330, 330, 0.8], [250, 360, 0.75], [325, 420, 0.7], [210, 340, 0.6],
  [40, 280, 0.9], [95, 260, 1.05], [150, 280, 0.7], [30, 215, 0.7], [70, 175, 0.85],
  [320, 120, 1], [290, 95, 0.75], [335, 175, 0.7], [30, 90, 0.8],
];
const GIFTS = [[215, 590, 30], [150, 440, 26], [335, 500, 24], [180, 250, 26], [110, 120, 24], [310, 200, 22]];
const SPARKLES = [[38, 6], [62, 4], [30, 16], [70, 15]];

const road =
  `M30,660 ` + STOPS.map((p) => `L${p.x},${p.y}`).join(' ') + ` L${STAR_AT.x},${STAR_AT.y + 50}`;

function Scenery() {
  return (
    <svg className="road-svg" viewBox="0 0 360 660" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="tree-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9f3df" /><stop offset="1" stopColor="#7fdcc0" /></linearGradient>
        <linearGradient id="tree-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8be3c8" /><stop offset="1" stopColor="#4fc3a1" /></linearGradient>
        <symbol id="tree" viewBox="0 0 40 48">
          <ellipse cx="20" cy="45" rx="13" ry="3" fill="#000" opacity="0.08" />
          <path d="M20 2 L4 40 Q20 46 20 46Z" fill="url(#tree-l)" />
          <path d="M20 2 L36 40 Q20 46 20 46Z" fill="url(#tree-r)" />
          <path d="M20 2 L14 16 Q20 19 26 16Z" fill="#fff" />
        </symbol>
        <symbol id="mini-gift" viewBox="0 0 30 30">
          <ellipse cx="15" cy="28" rx="11" ry="2.4" fill="#000" opacity="0.1" />
          <rect x="5" y="12" width="20" height="15" rx="3" fill="#ff5c5c" />
          <rect x="3" y="9" width="24" height="6" rx="2.5" fill="#ff8a8a" />
          <rect x="13" y="9" width="4" height="18" fill="#bff0ea" />
          <path d="M15 9 C9 2 4 6 8 9Z M15 9 C21 2 26 6 22 9Z" fill="#bff0ea" />
        </symbol>
        <radialGradient id="star-glow">
          <stop offset="0" stopColor="#fff3b0" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#ffe066" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="map-glow" cx={STAR_AT.x} cy={STAR_AT.y} r="110" fill="url(#star-glow)" />
      <path d={road} fill="none" stroke="#2f3442" strokeWidth="26" strokeLinejoin="round" strokeLinecap="round" />
      <path d={road} fill="none" stroke="#454b5c" strokeWidth="20" strokeLinejoin="round" strokeLinecap="round" />
      <path className="road-dash" d={road} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="7 7" strokeLinejoin="round" />
      {TREES.map(([x, y, s], i) => (
        <use key={'t' + i} href="#tree" x={x - 20 * s} y={y - 44 * s} width={40 * s} height={48 * s} />
      ))}
      {GIFTS.map(([x, y, s], i) => (
        <use key={'g' + i} href="#mini-gift" x={x - s / 2} y={y - s} width={s} height={s} />
      ))}
      <g transform="translate(318 560)">
        <ellipse cx="0" cy="22" rx="14" ry="3" fill="#000" opacity="0.08" />
        <circle cx="0" cy="10" r="12" fill="#fff" />
        <circle cx="0" cy="-6" r="8.5" fill="#fff" />
        <circle cx="-3" cy="-8" r="1.3" fill="#333" />
        <circle cx="3" cy="-8" r="1.3" fill="#333" />
        <path d="M0 -5 L7 -3.5 L0 -2.5Z" fill="#ff8a1f" />
        <path d="M-8 -12 Q0 -24 8 -12Z" fill="#e53935" />
        <circle cx="0" cy="-20" r="2.5" fill="#fff" />
      </g>
    </svg>
  );
}

function StopTile({ week }) {
  const open = week.enabled;
  const p = STOPS[week.week - 1];
  const style = { left: (p.x / 360) * 100 + '%', top: (p.y / 660) * 100 + '%' };
  const inner = (
    <>
      <span className="tile">
        {open ? <WeekArt week={week.week} /> : <span className="lock"><LockIcon /></span>}
        <span className="label">WEEK {week.week}</span>
      </span>
      <span className="badge-num">{week.week}</span>
    </>
  );
  return open ? (
    <Link to={`/week/${week.week}`} className={`stop open week-${week.week}`} style={style} aria-label={`Week ${week.week}: ${week.title} — start`}>
      {inner}
    </Link>
  ) : (
    <div className={`stop locked week-${week.week}`} style={style} role="img" aria-label={`Week ${week.week} — not open yet`}>
      {inner}
    </div>
  );
}

export default function RoadMap({ weeks }) {
  return (
    <div className="journey">
      <Scenery />
      <div className="goal">
        <Star />
        <div className="tag">
          Bethlehem · <span lang="ar">بيت لحم</span>
        </div>
      </div>
      {SPARKLES.map(([x, y], i) => (
        <i key={i} className="sparkle" style={{ left: x + '%', top: y + '%', animationDelay: i * 0.6 + 's' }} />
      ))}
      {(weeks || []).map((w) => (
        <StopTile key={w.week} week={w} />
      ))}
    </div>
  );
}

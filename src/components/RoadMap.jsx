/* The snowy winding road: Week 1 at the bottom → the Star of Bethlehem at the top. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, WeekArt, Santa, Snowman, Reindeer, DecoTreeGroup, CandyCaneGroup } from './Art.jsx';
import { LockIcon } from './Icons.jsx';
import { confetti } from '../lib/toast.jsx';

/** Stop positions inside the 360×660 map. */
export const STOPS = [
  { x: 84, y: 580 },
  { x: 276, y: 470 },
  { x: 84, y: 360 },
  { x: 276, y: 250 },
];
const STAR_AT = { x: 180, y: 78 };

const TREES = [
  [240, 612, 1.1], [200, 640, 0.7], [140, 640, 0.9], [20, 640, 0.8],
  [110, 515, 0.75], [150, 495, 0.85], [200, 470, 0.6],
  [250, 360, 0.75], [210, 340, 0.6],
  [30, 270, 0.75], [335, 190, 0.7], [30, 90, 0.8], [250, 40, 0.6],
];
const DECO_TREES = [[55, 175, 1.2], [310, 140, 1.1], [125, 285, 1.0]];
const CANES = [[230, 640, 1], [28, 345, 0.9], [338, 262, 0.9], [175, 560, 0.8]];
const LIGHT_COLORS = ['#ff3b3b', '#ffcf33', '#22c55e', '#3b82f6'];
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
      {LIGHT_COLORS.map((c, i) => (
        <path key={c} className={'road-light l' + i} d={road} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round"
          strokeLinejoin="round" strokeDasharray="0 28" strokeDashoffset={-i * 7} />
      ))}
      {TREES.map(([x, y, s], i) => (
        <use key={'t' + i} href="#tree" x={x - 20 * s} y={y - 44 * s} width={40 * s} height={48 * s} />
      ))}
      {GIFTS.map(([x, y, s], i) => (
        <use key={'g' + i} href="#mini-gift" x={x - s / 2} y={y - s} width={s} height={s} />
      ))}
      {DECO_TREES.map(([x, y, s], i) => <DecoTreeGroup key={'d' + i} x={x} y={y} s={s} />)}
      {CANES.map(([x, y, s], i) => <CandyCaneGroup key={'c' + i} x={x} y={y} s={s} />)}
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

/** Characters you can tap: [component, feet x, feet y, width %, message]. */
const FRIENDS = [
  { id: 'santa', Comp: Santa, x: 300, y: 614, w: 25, say: 'Ho ho ho! 🎅 Good luck in this week’s quiz!' },
  { id: 'snowman', Comp: Snowman, x: 50, y: 502, w: 18, say: 'Brrr! ⛄ Answer fast, I’m freezing!' },
  { id: 'deer', Comp: Reindeer, x: 308, y: 378, w: 21, say: '🦌 Follow the lights to the star!' },
];

function Friend({ f, talking, onTap }) {
  return (
    <button
      type="button"
      className={'friend ' + f.id + (talking ? ' talking' : '')}
      style={{ left: (f.x / 360) * 100 + '%', top: (f.y / 660) * 100 + '%', width: f.w + '%' }}
      onClick={onTap}
      aria-label={f.say}
    >
      <f.Comp />
      {talking && <span className="bubble">{f.say}</span>}
    </button>
  );
}

export default function RoadMap({ weeks }) {
  const [talking, setTalking] = useState(null);
  useEffect(() => {
    if (!talking) return;
    const t = setTimeout(() => setTalking(null), 2600);
    return () => clearTimeout(t);
  }, [talking]);

  return (
    <div className="journey">
      <Scenery />
      {FRIENDS.map((f) => (
        <Friend key={f.id} f={f} talking={talking === f.id} onTap={() => setTalking(f.id)} />
      ))}
      <button type="button" className={'goal' + (talking === 'star' ? ' talking' : '')}
        aria-label="The Star of Bethlehem"
        onClick={() => { setTalking('star'); confetti(); }}>
        <Star />
        <span className="tag">
          Bethlehem · <span lang="ar">بيت لحم</span>
        </span>
        {talking === 'star' && <span className="bubble">✨ Finish all 4 weeks to reach the star!</span>}
      </button>
      {SPARKLES.map(([x, y], i) => (
        <i key={i} className="sparkle" style={{ left: x + '%', top: y + '%', animationDelay: i * 0.6 + 's' }} />
      ))}
      {(weeks || []).map((w) => (
        <StopTile key={w.week} week={w} />
      ))}
    </div>
  );
}

/* The background: party lights (bokeh), twinkling coloured stars, lots of snow,
   a snowy ground, and big clay characters around the edges on wide screens. */
import { useMemo } from 'react';
import { Star, Gift, Bell, Santa, Reindeer, Snowman, XmasTree } from './Art.jsx';
import { SnowGround } from './Festive.jsx';

const BOKEH = ['#ff3b3b', '#22c55e', '#ffcf33', '#3b82f6', '#ff6bd6', '#a855f7', '#ff8a1f'];
const STAR_COLORS = ['#ffcf33', '#ffffff', '#ff6bd6', '#ffe066', '#7dd3fc'];
const FLAKES = ['❄', '❅', '❆', '•', '❄'];
const rnd = (a, b) => a + Math.random() * (b - a);

export default function Sky() {
  const { flakes, bokeh, stars } = useMemo(
    () => ({
      flakes: Array.from({ length: 44 }, (_, i) => ({
        ch: FLAKES[i % FLAKES.length],
        style: {
          left: rnd(0, 100) + '%',
          fontSize: rnd(9, 24) + 'px',
          animationDuration: rnd(10, 22) + 's',
          animationDelay: -rnd(0, 24) + 's',
          '--drift': rnd(-50, 50).toFixed(0) + 'px',
          opacity: rnd(0.55, 0.95).toFixed(2),
        },
      })),
      bokeh: Array.from({ length: 16 }, (_, i) => {
        const size = rnd(26, 90);
        return {
          left: rnd(0, 100) + '%',
          top: rnd(0, 100) + '%',
          width: size + 'px',
          height: size + 'px',
          background: BOKEH[i % BOKEH.length],
          animationDelay: -rnd(0, 6) + 's',
          animationDuration: rnd(4, 8) + 's',
        };
      }),
      stars: Array.from({ length: 18 }, (_, i) => ({
        left: rnd(0, 100) + '%',
        top: rnd(0, 90) + '%',
        width: rnd(10, 20) + 'px',
        color: STAR_COLORS[i % STAR_COLORS.length],
        animationDelay: -rnd(0, 3) + 's',
      })),
    }),
    []
  );

  return (
    <div className="sky" aria-hidden="true">
      {bokeh.map((style, i) => <span key={'b' + i} className="bokeh" style={style} />)}
      {stars.map((style, i) => (
        <svg key={'s' + i} className="twinkle-star" viewBox="0 0 20 20" style={style}>
          <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z" fill="currentColor" />
        </svg>
      ))}
      {flakes.map((f, i) => <span key={'f' + i} className="flake" style={f.style}>{f.ch}</span>)}
      <div className="scenery">
        <Star className="sc sc-star" />
        <Gift className="sc sc-gift" />
        <Bell className="sc sc-bell" />
        <Santa className="sc sc-santa" />
        <Reindeer className="sc sc-deer" />
        <XmasTree className="sc sc-tree" />
        <Snowman className="sc sc-snowman" />
      </div>
      <SnowGround />
    </div>
  );
}

/* Falling snow, plus big clay objects around the edges on wide screens. */
import { useMemo } from 'react';
import { Star, Gift, Bell, Ornament, Stocking } from './Art.jsx';

export default function Sky() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 26 }, () => ({
        left: Math.random() * 100 + '%',
        fontSize: 10 + Math.random() * 16 + 'px',
        animationDuration: 12 + Math.random() * 14 + 's',
        animationDelay: -Math.random() * 24 + 's',
        '--drift': (Math.random() * 80 - 40).toFixed(0) + 'px',
      })),
    []
  );
  return (
    <div className="sky" aria-hidden="true">
      {flakes.map((style, i) => (
        <span key={i} className="flake" style={style}>❄</span>
      ))}
      <div className="scenery">
        <Star className="sc sc-star" />
        <Gift className="sc sc-gift" />
        <Bell className="sc sc-bell" />
        <Ornament className="sc sc-orn" />
        <Stocking className="sc sc-stock" />
      </div>
    </div>
  );
}

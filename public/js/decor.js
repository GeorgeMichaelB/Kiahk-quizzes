/* Shared art and helpers: soft 3D "clay" Christmas objects drawn in SVG, snow, toasts, confetti, DOM helper. */
(function () {
  let uid = 0;
  const nid = (p) => p + ++uid;

  function starPoints(cx, cy, R, r, n = 5) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI / n) * i - Math.PI / 2;
      const rad = i % 2 ? r : R;
      pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }

  /* ---------------- clay objects (each is a 120×120 SVG) ---------------- */
  const ART = {
    star() {
      const g = nid('s');
      const pts = starPoints(60, 62, 50, 23);
      return `
  <defs>
    <radialGradient id="${g}" cx="38%" cy="30%" r="75%">
      <stop offset="0" stop-color="#fff9d6"/><stop offset="0.35" stop-color="#ffd84a"/><stop offset="1" stop-color="#f5a000"/>
    </radialGradient>
  </defs>
  <polygon points="${starPoints(60, 67, 50, 23)}" fill="#e08a00" stroke="#e08a00" stroke-width="12" stroke-linejoin="round"/>
  <polygon points="${pts}" fill="url(#${g})" stroke="url(#${g})" stroke-width="12" stroke-linejoin="round"/>
  <ellipse cx="44" cy="42" rx="11" ry="6" fill="#fff" opacity="0.7" transform="rotate(-35 44 42)"/>
  <circle cx="62" cy="34" r="3" fill="#fff" opacity="0.6"/>`;
    },
    gift() {
      const a = nid('g'), b = nid('g');
      return `
  <defs>
    <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#d92b2b"/></linearGradient>
    <linearGradient id="${b}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fe08a"/><stop offset="1" stop-color="#1fa64f"/></linearGradient>
  </defs>
  <ellipse cx="60" cy="108" rx="40" ry="7" fill="#000" opacity="0.10"/>
  <rect x="22" y="52" width="76" height="54" rx="10" fill="url(#${a})"/>
  <rect x="22" y="52" width="76" height="12" fill="#b91c1c" opacity="0.35"/>
  <rect x="16" y="40" width="88" height="20" rx="8" fill="#ff7a7a"/>
  <rect x="52" y="40" width="16" height="66" rx="3" fill="url(#${b})"/>
  <path d="M60 40 C40 18 22 30 34 40 C40 45 52 42 60 40Z" fill="url(#${b})"/>
  <path d="M60 40 C80 18 98 30 86 40 C80 45 68 42 60 40Z" fill="url(#${b})"/>
  <circle cx="60" cy="40" r="7" fill="#22b357"/>
  <ellipse cx="34" cy="46" rx="9" ry="3.5" fill="#fff" opacity="0.55"/>
  <ellipse cx="32" cy="72" rx="4" ry="12" fill="#fff" opacity="0.25"/>`;
    },
    bell() {
      const a = nid('b');
      return `
  <defs>
    <radialGradient id="${a}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.4" stop-color="#ffcf33"/><stop offset="1" stop-color="#e59400"/></radialGradient>
  </defs>
  <ellipse cx="60" cy="110" rx="36" ry="6" fill="#000" opacity="0.10"/>
  <circle cx="60" cy="100" r="9" fill="#e53935"/>
  <path d="M60 22 C36 22 30 46 30 66 C30 82 22 88 18 94 L102 94 C98 88 90 82 90 66 C90 46 84 22 60 22Z" fill="url(#${a})"/>
  <rect x="16" y="88" width="88" height="12" rx="6" fill="#f0a500"/>
  <rect x="16" y="88" width="88" height="5" rx="2.5" fill="#ffe08a"/>
  <path d="M60 22 C50 6 30 10 34 22 C44 24 52 24 60 22Z" fill="#22b357"/>
  <path d="M60 22 C70 6 90 10 86 22 C76 24 68 24 60 22Z" fill="#1d9a4b"/>
  <circle cx="55" cy="18" r="5" fill="#e53935"/><circle cx="64" cy="16" r="5" fill="#ff5252"/>
  <ellipse cx="44" cy="48" rx="6" ry="14" fill="#fff" opacity="0.5" transform="rotate(15 44 48)"/>`;
    },
    ornament() {
      const a = nid('o');
      return `
  <defs>
    <radialGradient id="${a}" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#b9d4ff"/><stop offset="0.45" stop-color="#5b8cff"/><stop offset="1" stop-color="#3550d6"/></radialGradient>
  </defs>
  <ellipse cx="60" cy="112" rx="32" ry="5" fill="#000" opacity="0.10"/>
  <circle cx="60" cy="18" r="6" fill="none" stroke="#d9a400" stroke-width="3"/>
  <rect x="49" y="22" width="22" height="13" rx="4" fill="#ffcf33"/>
  <rect x="49" y="22" width="22" height="4" rx="2" fill="#fff3b0"/>
  <circle cx="60" cy="70" r="38" fill="url(#${a})"/>
  <path d="M23 66 Q32 58 41 66 T60 66 T79 66 T97 66 L97 76 Q88 68 79 76 T60 76 T41 76 T23 76Z" fill="#fff" opacity="0.9"/>
  <circle cx="41" cy="88" r="3" fill="#ffcf33"/><circle cx="60" cy="92" r="3" fill="#ffcf33"/><circle cx="79" cy="88" r="3" fill="#ffcf33"/>
  <ellipse cx="45" cy="48" rx="10" ry="6" fill="#fff" opacity="0.6" transform="rotate(-30 45 48)"/>`;
    },
    stocking() {
      const a = nid('k');
      return `
  <defs>
    <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#d32f2f"/></linearGradient>
  </defs>
  <ellipse cx="56" cy="110" rx="36" ry="6" fill="#000" opacity="0.10"/>
  <path d="M40 34 L76 34 L76 70 C76 74 78 76 82 78 L94 84 C104 90 100 106 88 106 L52 106 C38 106 34 96 38 86 L40 80Z" fill="url(#${a})"/>
  <path d="M82 78 L94 84 C104 90 100 106 88 106 L80 106 C88 100 88 88 82 78Z" fill="#22b357"/>
  <path d="M40 86 C36 96 40 106 52 106 L58 106 C48 102 46 94 48 86Z" fill="#22b357"/>
  <rect x="34" y="18" width="48" height="20" rx="10" fill="#fff"/>
  <rect x="34" y="30" width="48" height="8" rx="4" fill="#dfe8f2"/>
  <circle cx="58" cy="56" r="3" fill="#fff"/><circle cx="50" cy="70" r="3" fill="#fff"/><circle cx="64" cy="76" r="3" fill="#fff"/>
  <ellipse cx="48" cy="48" rx="4" ry="10" fill="#fff" opacity="0.3"/>`;
    },
  };

  function clay(name, cls) {
    return `<svg class="clay ${cls || ''}" viewBox="0 0 120 120" aria-hidden="true">${ART[name]()}</svg>`;
  }

  const WEEK_ART = ['gift', 'bell', 'ornament', 'stocking'];

  /* ---------------- the winding road to the star ---------------- */
  function tree(x, y, s) {
    return `<use href="#tree" x="${x - 20 * s}" y="${y - 44 * s}" width="${40 * s}" height="${48 * s}"/>`;
  }

  /** Stops on the road (in the 360×640 map), Week 1 at the bottom → star at the top. */
  const STOPS = [
    { x: 84, y: 580 },
    { x: 276, y: 470 },
    { x: 84, y: 360 },
    { x: 276, y: 250 },
  ];
  const STAR_AT = { x: 180, y: 78 };

  function roadMapSvg() {
    const road = `M30,660 L${STOPS[0].x},${STOPS[0].y} L${STOPS[1].x},${STOPS[1].y} L${STOPS[2].x},${STOPS[2].y} L${STOPS[3].x},${STOPS[3].y} L${STAR_AT.x},${STAR_AT.y + 50}`;
    const trees = [
      [250, 610, 1.1], [300, 580, 0.8], [330, 625, 1], [200, 625, 0.7], [140, 640, 0.9],
      [40, 490, 1], [90, 505, 0.75], [140, 490, 0.85], [40, 430, 0.7], [200, 470, 0.6],
      [300, 380, 1.1], [330, 330, 0.8], [250, 360, 0.75], [325, 420, 0.7], [210, 340, 0.6],
      [40, 280, 0.9], [95, 260, 1.05], [150, 280, 0.7], [30, 215, 0.7], [70, 175, 0.85],
      [320, 120, 1], [290, 95, 0.75], [335, 175, 0.7], [30, 90, 0.8],
    ].map(([x, y, s]) => tree(x, y, s)).join('');
    const gifts = [
      [215, 590, 30], [150, 440, 26], [335, 500, 24], [180, 250, 26], [110, 120, 24], [310, 200, 22],
    ].map(([x, y, s]) => `<use href="#mini-gift" x="${x - s / 2}" y="${y - s}" width="${s}" height="${s}"/>`).join('');
    return `
<svg class="road-svg" viewBox="0 0 360 660" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <linearGradient id="tree-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9f3df"/><stop offset="1" stop-color="#7fdcc0"/></linearGradient>
    <linearGradient id="tree-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8be3c8"/><stop offset="1" stop-color="#4fc3a1"/></linearGradient>
    <symbol id="tree" viewBox="0 0 40 48">
      <ellipse cx="20" cy="45" rx="13" ry="3" fill="#000" opacity="0.08"/>
      <path d="M20 2 L4 40 Q20 46 20 46Z" fill="url(#tree-l)"/>
      <path d="M20 2 L36 40 Q20 46 20 46Z" fill="url(#tree-r)"/>
      <path d="M20 2 L14 16 Q20 19 26 16Z" fill="#fff"/>
    </symbol>
    <symbol id="mini-gift" viewBox="0 0 30 30">
      <ellipse cx="15" cy="28" rx="11" ry="2.4" fill="#000" opacity="0.1"/>
      <rect x="5" y="12" width="20" height="15" rx="3" fill="#ff5c5c"/>
      <rect x="3" y="9" width="24" height="6" rx="2.5" fill="#ff8a8a"/>
      <rect x="13" y="9" width="4" height="18" fill="#bff0ea"/>
      <path d="M15 9 C9 2 4 6 8 9Z M15 9 C21 2 26 6 22 9Z" fill="#bff0ea"/>
    </symbol>
    <radialGradient id="star-glow"><stop offset="0" stop-color="#fff3b0" stop-opacity="0.95"/><stop offset="0.5" stop-color="#ffe066" stop-opacity="0.35"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></radialGradient>
  </defs>
  <circle class="map-glow" cx="${STAR_AT.x}" cy="${STAR_AT.y}" r="110" fill="url(#star-glow)"/>
  <path d="${road}" fill="none" stroke="#2f3442" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="${road}" fill="none" stroke="#454b5c" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>
  <path class="road-dash" d="${road}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 7" stroke-linejoin="round"/>
  ${trees}
  ${gifts}
  <g transform="translate(318 560)">
    <ellipse cx="0" cy="22" rx="14" ry="3" fill="#000" opacity="0.08"/>
    <circle cx="0" cy="10" r="12" fill="#fff"/><circle cx="0" cy="-6" r="8.5" fill="#fff"/>
    <circle cx="-3" cy="-8" r="1.3" fill="#333"/><circle cx="3" cy="-8" r="1.3" fill="#333"/>
    <path d="M0 -5 L7 -3.5 L0 -2.5Z" fill="#ff8a1f"/>
    <path d="M-8 -12 Q0 -24 8 -12Z" fill="#e53935"/><circle cx="0" cy="-20" r="2.5" fill="#fff"/>
  </g>
</svg>`;
  }

  /* ---------------- snow + desktop scenery ---------------- */
  function buildSky() {
    const sky = document.createElement('div');
    sky.className = 'sky';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (let i = 0; i < 26; i++) {
        const f = document.createElement('span');
        f.className = 'flake';
        f.textContent = '❄';
        f.style.left = Math.random() * 100 + '%';
        f.style.fontSize = 10 + Math.random() * 16 + 'px';
        f.style.animationDuration = 12 + Math.random() * 14 + 's';
        f.style.animationDelay = -Math.random() * 24 + 's';
        f.style.setProperty('--drift', (Math.random() * 80 - 40).toFixed(0) + 'px');
        sky.appendChild(f);
      }
    }
    // Big clay objects around the edges, only visible on wide screens.
    const scenery = document.createElement('div');
    scenery.className = 'scenery';
    scenery.innerHTML =
      clay('star', 'sc sc-star') + clay('gift', 'sc sc-gift') + clay('bell', 'sc sc-bell') +
      clay('ornament', 'sc sc-orn') + clay('stocking', 'sc sc-stock');
    sky.appendChild(scenery);
    document.body.prepend(sky);
  }

  function toast(msg, isError) {
    const old = document.querySelector('.toast');
    if (old) old.remove();
    const t = document.createElement('div');
    t.className = 'toast' + (isError ? ' error' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }

  function confetti() {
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

  /** Tiny DOM helper: h('div.card', {onclick}, children...) — text is always set safely. */
  function h(tag, attrs, ...children) {
    const [name, ...classes] = tag.split('.');
    const el = document.createElement(name || 'div');
    if (classes.length) el.className = classes.join(' ');
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
        else if (k === 'html') el.innerHTML = v; // only ever used with our own SVG strings
        else if (k in el && k !== 'list' && k !== 'form') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  const ICONS = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  };

  window.Decor = { clay, WEEK_ART, STOPS, STAR_AT, roadMapSvg, buildSky, toast, confetti, h, ICONS };
})();

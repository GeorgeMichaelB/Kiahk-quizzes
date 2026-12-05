/* Shared decorations: the Star of Bethlehem, the starry sky, snow and the garland of lights. */
(function () {
  let uid = 0;

  /** The big golden star with a long downward ray. */
  function starSvg(cls) {
    const id = 'st' + ++uid;
    return `
<svg class="${cls || ''}" viewBox="0 0 230 260" aria-hidden="true">
  <defs>
    <radialGradient id="${id}a" cx="50%" cy="42%" r="60%">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.25" stop-color="#fff3b0"/>
      <stop offset="0.6" stop-color="#ffcc33"/>
      <stop offset="1" stop-color="#f59e0b"/>
    </radialGradient>
    <radialGradient id="${id}b" cx="50%" cy="42%" r="50%">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#fff7cc"/>
    </radialGradient>
  </defs>
  <polygon fill="url(#${id}a)" points="115.0,10.0 120.7,96.1 147.5,77.5 128.9,104.3 207.0,110.0 128.9,115.7 147.5,142.5 120.7,123.9 115.0,255.0 109.3,123.9 82.5,142.5 101.1,115.7 23.0,110.0 101.1,104.3 82.5,77.5 109.3,96.1"/>
  <polygon fill="url(#${id}b)" opacity="0.95" points="115.0,50.0 118.1,102.6 133.4,91.6 122.4,106.9 169.0,110.0 122.4,113.1 133.4,128.4 118.1,117.4 115.0,190.0 111.9,117.4 96.6,128.4 107.6,113.1 61.0,110.0 107.6,106.9 96.6,91.6 111.9,102.6"/>
  <circle cx="115" cy="110" r="9" fill="#fff"/>
</svg>`;
  }

  /** Small five-point star used in the top bar and the score badge. */
  function smallStarSvg(cls) {
    const id = 'ss' + ++uid;
    return `
<svg class="${cls || ''}" viewBox="0 0 100 100" aria-hidden="true">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#ffcc33"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
  <polygon fill="url(#${id})" stroke="#fff6cf" stroke-width="2" stroke-linejoin="round"
    points="50,4 61.8,35.5 95.6,36.9 69.1,57.8 78.2,90.3 50,71.6 21.8,90.3 30.9,57.8 4.4,36.9 38.2,35.5"/>
</svg>`;
  }

  function buildSky() {
    const sky = document.createElement('div');
    sky.className = 'sky';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('i');
      s.className = 'twinkle';
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.animationDelay = Math.random() * 3 + 's';
      const size = 1 + Math.random() * 2.5;
      s.style.width = s.style.height = size + 'px';
      sky.appendChild(s);
    }
    if (!reduce) {
      const flakes = ['❄', '❅', '❆', '•'];
      for (let i = 0; i < 34; i++) {
        const f = document.createElement('span');
        f.className = 'flake';
        f.textContent = flakes[i % flakes.length];
        f.style.left = Math.random() * 100 + '%';
        f.style.fontSize = 8 + Math.random() * 14 + 'px';
        f.style.animationDuration = 9 + Math.random() * 14 + 's';
        f.style.animationDelay = -Math.random() * 20 + 's';
        f.style.setProperty('--drift', (Math.random() * 120 - 60).toFixed(0) + 'px');
        f.style.opacity = (0.4 + Math.random() * 0.5).toFixed(2);
        sky.appendChild(f);
      }
    }
    document.body.prepend(sky);
  }

  function buildGarland(target) {
    const colors = ['#ff3b5c', '#ffcc33', '#22c55e', '#3b82f6', '#a855f7', '#ff8a1f', '#ec4899', '#14b8a6'];
    const n = 22;
    let bulbs = '';
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 1000;
      // y follows the sagging wire
      const t = ((i + 0.5) % (n / 2)) / (n / 2);
      const y = 8 + Math.sin(t * Math.PI) * 22;
      const c = colors[i % colors.length];
      bulbs += `<g class="bulb" color="${c}"><rect x="${x - 3}" y="${y}" width="6" height="6" rx="1" fill="#2f3a2f"/><ellipse cx="${x}" cy="${y + 15}" rx="6" ry="10" fill="${c}"/></g>`;
    }
    target.innerHTML = `<svg viewBox="0 0 1000 54" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,8 Q250,52 500,8 Q750,52 1000,8" fill="none" stroke="#1f4d2b" stroke-width="3"/>${bulbs}</svg>`;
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
    const colors = ['#ff3b5c', '#ffcc33', '#22c55e', '#3b82f6', '#a855f7', '#ff8a1f', '#ec4899', '#14b8a6'];
    for (let i = 0; i < 120; i++) {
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

  window.Decor = { starSvg, smallStarSvg, buildSky, buildGarland, toast, confetti, h };
})();

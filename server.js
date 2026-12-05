'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');

const store = require('./lib/store');
const auth = require('./lib/auth');
const backup = require('./lib/backup');
const exporter = require('./lib/export');

const DEV = process.argv.includes('--dev');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // so HTTPS is detected behind Render / Railway / nginx

/* ---------------- security headers ---------------- */
app.use((req, res, next) => {
  if (DEV) return next(); // Vite's dev server needs inline scripts; the strict policy applies to the real site
  res.set({
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
  });
  next();
});

/* ---------------- simple rate limiter ---------------- */
function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const key = req.ip;
    const n = (hits.get(key) || 0) + 1;
    hits.set(key, n);
    if (n > max) return res.status(429).json({ error: message });
    next();
  };
}

const json = express.json({ limit: '2mb' });
const weekParam = (req) => {
  const n = Number(req.params.week);
  return store.WEEK_NUMBERS.includes(n) ? n : null;
};

/* =========================================================
 *  Public API (students)
 * ========================================================= */

app.get('/api/weeks', (req, res) => {
  const content = store.getContent();
  res.json(
    store.WEEK_NUMBERS.map((n) => ({
      week: n,
      title: content.weeks[n].title,
      enabled: content.weeks[n].enabled,
    }))
  );
});

app.get('/api/weeks/:week', (req, res) => {
  const n = weekParam(req);
  if (!n) return res.status(404).json({ error: 'No such week.' });
  const content = store.getContent();
  const week = content.weeks[n];
  // The admin may preview a closed week; students may not.
  const preview = !week.enabled && auth.isAdmin(req);
  if (!week.enabled && !preview) return res.status(403).json({ error: 'This week is not open yet.' });
  res.json({ week: n, preview, quiz: store.publicWeek(week), classes: content.classes });
});

app.post(
  '/api/weeks/:week/submit',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 60, message: 'Too many submissions from this network. Please wait a few minutes.' }),
  json,
  (req, res) => {
    const n = weekParam(req);
    if (!n) return res.status(404).json({ error: 'No such week.' });
    const content = store.getContent();
    const week = content.weeks[n];
    if (!week.enabled) return res.status(403).json({ error: 'This week is closed.' });

    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.replace(/\s+/g, ' ').trim() : '';
    const className = typeof body.className === 'string' ? body.className : '';
    if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Please write your name.' });
    if (!content.classes.includes(className)) return res.status(400).json({ error: 'Please choose your class.' });

    const given = body.answers && typeof body.answers === 'object' ? body.answers : {};
    const questions = store.questionsOf(week);
    const answers = [];
    const results = {};
    let score = 0;
    let total = 0;

    for (const q of questions) {
      let value = given[q.id];
      if (q.type === 'mcq') value = Number.isInteger(value) && value >= 0 && value < q.options.length ? value : null;
      if (q.type === 'tf') value = typeof value === 'boolean' ? value : null;
      if (value === null && q.required) return res.status(400).json({ error: 'Please answer every required question.', qid: q.id });

      const hasKey = q.correct !== null && q.correct !== undefined;
      const isCorrect = hasKey && value === q.correct;
      total += q.points;
      if (isCorrect) score += q.points;

      const label = (v) => (v === null || v === undefined ? '' : q.type === 'tf' ? (v ? 'True' : 'False') : q.options[v]);
      answers.push({
        qid: q.id,
        type: q.type,
        text: q.text,
        answer: label(value),
        correctAnswer: label(q.correct),
        isCorrect,
        points: q.points,
      });
      results[q.id] = { answer: value, correct: hasKey ? q.correct : null, isCorrect, points: q.points };
    }

    const record = {
      id: crypto.randomUUID(),
      week: n,
      weekTitle: week.title,
      name,
      className,
      score,
      total,
      submittedAt: new Date().toISOString(),
      answers,
    };
    try {
      store.appendResponse(record);
    } catch (err) {
      console.error('Could not save response:', err);
      return res.status(500).json({ error: 'Sorry, your answers could not be saved. Please tell the servant.' });
    }
    res.json({ score, total, results });
  }
);

/* =========================================================
 *  Admin API
 * ========================================================= */

app.post(
  '/api/admin/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many sign-in attempts. Try again in 15 minutes.' }),
  json,
  (req, res) => {
    const { username, password } = req.body || {};
    if (!auth.checkCredentials(username, password)) return res.status(401).json({ error: 'Wrong username or password.' });
    auth.setSessionCookie(req, res);
    res.json({ ok: true });
  }
);

app.post('/api/admin/logout', (req, res) => {
  auth.clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => res.json({ admin: auth.isAdmin(req) }));

const admin = express.Router();
admin.use(auth.requireAdmin);

admin.get('/content', (req, res) => {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const r of store.readResponses()) counts[r.week] = (counts[r.week] || 0) + 1;
  res.json({ ...store.getContent(), responseCounts: counts });
});

admin.put('/weeks/:week', json, (req, res) => {
  const n = weekParam(req);
  if (!n) return res.status(404).json({ error: 'No such week.' });
  const content = store.getContent();
  const next = { ...content, weeks: { ...content.weeks, [n]: store.cleanWeek(req.body || {}, content.weeks[n]) } };
  store.saveContent(next);
  res.json(next.weeks[n]);
});

admin.patch('/weeks/:week/enabled', json, (req, res) => {
  const n = weekParam(req);
  if (!n || typeof (req.body || {}).enabled !== 'boolean') return res.status(400).json({ error: 'Bad request.' });
  const content = store.getContent();
  const next = { ...content, weeks: { ...content.weeks, [n]: { ...content.weeks[n], enabled: req.body.enabled } } };
  store.saveContent(next);
  res.json({ week: n, enabled: req.body.enabled });
});

admin.put('/classes', json, (req, res) => {
  const content = store.getContent();
  const next = { ...content, classes: store.cleanClasses((req.body || {}).classes) };
  store.saveContent(next);
  res.json(next.classes);
});

const IMAGE_TYPES = [
  { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', test: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'gif', test: (b) => b.slice(0, 3).toString('ascii') === 'GIF' },
  { ext: 'webp', test: (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP' },
];

admin.post('/upload', express.raw({ type: 'image/*', limit: '10mb' }), (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || buf.length < 16) return res.status(400).json({ error: 'Please choose an image.' });
  const type = IMAGE_TYPES.find((t) => t.test(buf));
  if (!type) return res.status(400).json({ error: 'Only JPG, PNG, GIF or WEBP images are allowed.' });
  const name = `${crypto.randomBytes(12).toString('hex')}.${type.ext}`;
  store.writeFileAtomic(path.join(store.UPLOADS_DIR, name), buf);
  res.json({ name });
});

admin.get('/responses', (req, res) => {
  const week = Number(req.query.week) || null;
  let list = store.readResponses();
  if (week) list = list.filter((r) => r.week === week);
  res.json(list.reverse());
});

admin.get('/export.csv', (req, res) => {
  const week = Number(req.query.week) || null;
  const csv = exporter.toCsv(store.readResponses(), week);
  const name = `kiahk-responses-${week ? `week${week}-` : ''}${backup.todayKey()}.csv`;
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` });
  res.send(csv);
});

const weekTitles = (content) => Object.fromEntries(store.WEEK_NUMBERS.map((n) => [n, content.weeks[n].title]));

admin.get('/export.xlsx', async (req, res, next) => {
  try {
    const week = Number(req.query.week) || null;
    let list = store.readResponses();
    if (week) list = list.filter((r) => r.week === week);
    const buf = await exporter.toXlsx(list, weekTitles(store.getContent()));
    const name = `kiahk-responses-${week ? `week${week}-` : ''}${backup.todayKey()}.xlsx`;
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`,
    });
    res.send(Buffer.from(buf));
  } catch (err) {
    next(err);
  }
});

admin.get('/backups', (req, res) => res.json({ keepDays: backup.KEEP_DAYS, backups: backup.listBackups() }));

admin.post('/backups', (req, res) => {
  const day = backup.runBackup();
  res.json({ ok: true, day });
});

admin.get('/backups/:day', (req, res) => {
  const file = backup.backupPath(req.params.day);
  if (!file) return res.status(404).json({ error: 'Backup not found.' });
  res.download(file, `kiahk-backup-${req.params.day}.json`);
});

admin.get('/backups/:day/xlsx', async (req, res, next) => {
  try {
    const data = backup.readBackup(req.params.day);
    if (!data) return res.status(404).json({ error: 'Backup not found.' });
    const buf = await exporter.toXlsx(data.responses || [], weekTitles(data.content));
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="kiahk-responses-backup-${req.params.day}.xlsx"`,
    });
    res.send(Buffer.from(buf));
  } catch (err) {
    next(err);
  }
});

/* Restores quizzes, week switches and classes from a backup. Responses are never touched. */
admin.post('/backups/:day/restore-quizzes', json, (req, res) => {
  if ((req.body || {}).confirm !== 'RESTORE') return res.status(400).json({ error: 'Type RESTORE to confirm.' });
  const data = backup.readBackup(req.params.day);
  if (!data || !data.content || !data.content.weeks) return res.status(404).json({ error: 'Backup not found.' });
  // Keep a copy of the current quizzes first, so the restore itself can be undone.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  store.writeFileAtomic(
    path.join(store.BACKUPS_DIR, `before-restore-${stamp}.json`),
    JSON.stringify({ createdAt: new Date().toISOString(), content: store.getContent() })
  );
  store.saveContent(data.content);
  res.json({ ok: true });
});

app.use('/api/admin', admin);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

/* ---------------- uploaded pictures ---------------- */
app.use(
  '/uploads',
  express.static(store.UPLOADS_DIR, { maxAge: '365d', immutable: true, fallthrough: false, dotfiles: 'deny' })
);

/* ---------------- link preview (WhatsApp, Facebook, Telegram …) ---------------- */
const SITE_TITLE = 'Kiahk Quizzes · مسابقات شهر كيهك 🌟';
const VERSE = '«أَنَّهُ وُلِدَ لَكُمُ الْيَوْمَ فِي مَدِينَةِ دَاوُدَ مُخَلِّصٌ هُوَ الْمَسِيحُ الرَّبُّ» (لوقا 2: 11)';
const SITE_DESC = `${VERSE} 🎄 ادخل وحل مسابقة الأسبوع واعرف درجتك! Solve this week’s Kiahk quiz ⭐`;

function escapeAttr(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** The web address people reach the app on. Set PUBLIC_URL (e.g. https://kiahk.example.com) to fix it. */
function siteOrigin(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  return `${req.protocol}://${req.get('host')}`;
}

/** Fill the __OG_*__ placeholders in index.html, so a shared link shows the picture, title and verse. */
function withLinkPreview(html, req) {
  const origin = siteOrigin(req);
  let title = SITE_TITLE;
  const m = /^\/week\/([1-4])\/?$/.exec(req.path);
  if (m) {
    const week = store.getContent().weeks[m[1]];
    if (week && week.enabled && week.title) title = `${week.title} · مسابقات كيهك 🌟`;
  }
  const values = {
    __OG_TITLE__: title,
    __OG_DESC__: SITE_DESC,
    __OG_URL__: origin + req.path,
    __OG_IMAGE__: `${origin}/og-image.jpg?v=1`,
  };
  return html.replace(/__OG_[A-Z]+__/g, (key) => escapeAttr(values[key] ?? ''));
}

/* ---------------- the React app ---------------- */
async function start() {
  if (DEV) {
    // Development: Vite serves the React app with instant reload, on the same port as the API.
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
    app.use(vite.middlewares);
    app.get('/{*page}', async (req, res, next) => {
      try {
        const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, raw);
        res.type('html').send(withLinkPreview(html, req));
      } catch (err) {
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
  } else {
    const dist = path.join(__dirname, 'dist');
    if (!fs.existsSync(path.join(dist, 'index.html'))) {
      console.error('\nThe app has not been built yet. Run "npm run build" first (or use "npm run dev" while developing).\n');
      process.exit(1);
    }
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    // Every other page (/, /week/2, /admin …) is handled by React.
    const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    app.get('/{*page}', (req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.type('html').send(withLinkPreview(shell, req));
    });
  }

  app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That file is too big.' });
    if (err.status === 404) return res.status(404).send('Not found');
    console.error(err);
    res.status(500).json({ error: 'Something went wrong.' });
  });

  backup.start();
  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, () => {
    console.log(`\n  🌟 Kiahk Quizzes is running${DEV ? ' (development)' : ''}`);
    console.log(`     Open: http://localhost:${PORT}`);
    console.log(`     Admin: http://localhost:${PORT}/admin`);
    console.log(`     Data folder: ${store.DATA_DIR}\n`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});

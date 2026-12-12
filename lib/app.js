'use strict';
/*
 * The Express app: the API, uploaded pictures and security headers.
 * Used by server.js (your own computer / a server) and by api/index.js (Vercel).
 */
const crypto = require('crypto');
const express = require('express');

const store = require('./store');
const auth = require('./auth');
const backup = require('./backup');
const exporter = require('./export');

/**
 * @param {object} options
 * @param {boolean} [options.dev]     development mode (no strict security policy, Vite needs inline scripts)
 * @param {Function} [options.pages]  adds the routes that serve the React pages (server.js)
 */
function createApp({ dev = false, pages } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // so HTTPS is detected behind Vercel / Render / Railway / nginx

  /* ---------------- security headers ---------------- */
  app.use((req, res, next) => {
    if (dev) return next(); // Vite's dev server needs inline scripts; the strict policy applies to the real site
    res.set({
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob: https://i.ytimg.com",
        "media-src 'self' blob:",
        "frame-src https://www.youtube-nocookie.com",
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

  /* ---------------- storage ready (database tables, session secret) ---------------- */
  let ready = null;
  const whenReady = () => {
    if (!ready) {
      ready = Promise.all([store.storage.init(), auth.init()]).catch((err) => {
        ready = null;
        throw err;
      });
    }
    return ready;
  };
  /* Health check: is the data storage working? Shows no secrets. Open /api/health to see it. */
  app.get('/api/health', async (req, res) => {
    const info = { storage: store.storage.kind, node: process.version };
    try {
      await whenReady();
      await store.getContent();
      res.set('Cache-Control', 'no-store').json({ ok: true, ...info });
    } catch (err) {
      res
        .set('Cache-Control', 'no-store')
        .status(503)
        .json({ ok: false, ...info, error: err.expose ? err.message : `${err.code || err.name}: ${String(err.message).slice(0, 200)}` });
    }
  });

  app.use(['/api', '/uploads'], async (req, res, next) => {
    await whenReady();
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

  app.get('/api/weeks', async (req, res) => {
    const content = await store.getContent();
    res.json(
      store.WEEK_NUMBERS.map((n) => ({
        week: n,
        title: content.weeks[n].title,
        enabled: content.weeks[n].enabled,
      })),
    );
  });

  app.get('/api/weeks/:week', async (req, res) => {
    const n = weekParam(req);
    if (!n) return res.status(404).json({ error: 'No such week.' });
    const content = await store.getContent();
    const week = content.weeks[n];
    // The admin may preview a closed week; students may not.
    const preview = !week.enabled && auth.isAdmin(req);
    if (!week.enabled && !preview) return res.status(403).json({ error: 'This week is not open yet.' });
    res.json({ week: n, preview, quiz: store.publicWeek(week), classes: content.classes });
  });

  const AUDIO_TYPES = [
    { ext: 'webm', test: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
    { ext: 'ogg', test: (b) => b.slice(0, 4).toString('ascii') === 'OggS' },
    { ext: 'm4a', test: (b) => b.length >= 12 && b.slice(4, 8).toString('ascii') === 'ftyp' },
  ];

  app.post(
    '/api/weeks/:week/audio',
    rateLimit({
      windowMs: 10 * 60 * 1000,
      max: 120,
      message: 'Too many uploads from this network. Please wait a few minutes.',
    }),
    express.raw({ type: ['audio/*', 'video/webm', 'application/ogg', 'application/octet-stream'], limit: '1mb' }),
    async (req, res) => {
      const n = weekParam(req);
      if (!n) return res.status(404).json({ error: 'No such week.' });
      const content = await store.getContent();
      if (!content.weeks[n].enabled) return res.status(403).json({ error: 'This week is closed.' });

      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 16) return res.status(400).json({ error: 'Please record your answer first.' });
      const type = AUDIO_TYPES.find((t) => t.test(buf));
      if (!type) return res.status(400).json({ error: 'Unsupported audio format.' });
      const name = `${crypto.randomBytes(12).toString('hex')}.${type.ext}`;
      await store.storage.saveUpload(name, buf);
      res.json({ name, bytes: buf.length });
    },
  );

  app.post(
    '/api/weeks/:week/submit',
    rateLimit({
      windowMs: 10 * 60 * 1000,
      max: 60,
      message: 'Too many submissions from this network. Please wait a few minutes.',
    }),
    json,
    async (req, res) => {
      const n = weekParam(req);
      if (!n) return res.status(404).json({ error: 'No such week.' });
      const content = await store.getContent();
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
        if (q.type === 'audio') value = store.isAudioName(value) ? value : null;
        if (value === null && q.required)
          return res.status(400).json({ error: 'Please answer every required question.', qid: q.id });

        const isAudio = q.type === 'audio';
        const hasKey = !isAudio && q.correct !== null && q.correct !== undefined;
        const isCorrect = isAudio ? null : hasKey && value === q.correct;
        if (!isAudio) total += q.points;
        if (isCorrect) score += q.points;

        const label = (v) => (v === null || v === undefined ? '' : q.type === 'tf' ? (v ? 'True' : 'False') : q.options[v]);
        answers.push({
          qid: q.id,
          type: q.type,
          text: q.text,
          answer: isAudio ? value || '' : label(value),
          correctAnswer: isAudio ? '' : label(q.correct),
          isCorrect,
          points: q.points,
        });
        results[q.id] = { type: q.type, answer: value, correct: hasKey ? q.correct : null, isCorrect, points: q.points };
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
        await store.appendResponse(record);
      } catch (err) {
        console.error('Could not save response:', err);
        return res.status(500).json({ error: 'Sorry, your answers could not be saved. Please tell the servant.' });
      }
      await backup.refreshIfStale();
      res.json({ score, total, results });
    },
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
    },
  );

  app.post('/api/admin/logout', (req, res) => {
    auth.clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/admin/me', (req, res) => res.json({ admin: auth.isAdmin(req) }));

  const admin = express.Router();
  admin.use(auth.requireAdmin);

  admin.get('/content', async (req, res) => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const r of await store.readResponses()) counts[r.week] = (counts[r.week] || 0) + 1;
    res.json({ ...(await store.getContent()), responseCounts: counts });
  });

  admin.put('/weeks/:week', json, async (req, res) => {
    const n = weekParam(req);
    if (!n) return res.status(404).json({ error: 'No such week.' });
    const next = await store.updateContent((content) => ({
      ...content,
      weeks: { ...content.weeks, [n]: store.cleanWeek(req.body || {}, content.weeks[n]) },
    }));
    await backup.refreshIfStale();
    res.json(next.weeks[n]);
  });

  admin.patch('/weeks/:week/enabled', json, async (req, res) => {
    const n = weekParam(req);
    if (!n || typeof (req.body || {}).enabled !== 'boolean') return res.status(400).json({ error: 'Bad request.' });
    await store.updateContent((content) => ({
      ...content,
      weeks: { ...content.weeks, [n]: { ...content.weeks[n], enabled: req.body.enabled } },
    }));
    await backup.refreshIfStale();
    res.json({ week: n, enabled: req.body.enabled });
  });

  admin.put('/classes', json, async (req, res) => {
    const next = await store.updateContent((content) => ({ ...content, classes: store.cleanClasses((req.body || {}).classes) }));
    await backup.refreshIfStale();
    res.json(next.classes);
  });

  const IMAGE_TYPES = [
    { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { ext: 'png', test: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
    { ext: 'gif', test: (b) => b.slice(0, 3).toString('ascii') === 'GIF' },
    { ext: 'webp', test: (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP' },
  ];

  admin.post('/upload', express.raw({ type: 'image/*', limit: '4mb' }), async (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 16) return res.status(400).json({ error: 'Please choose an image.' });
    const type = IMAGE_TYPES.find((t) => t.test(buf));
    if (!type) return res.status(400).json({ error: 'Only JPG, PNG, GIF or WEBP images are allowed.' });
    const name = `${crypto.randomBytes(12).toString('hex')}.${type.ext}`;
    await store.storage.saveUpload(name, buf);
    res.json({ name });
  });

  admin.get('/responses', async (req, res) => {
    const week = Number(req.query.week) || null;
    let list = await store.readResponses();
    if (week) list = list.filter((r) => r.week === week);
    res.json(list.reverse());
  });

  const reqOrigin = (req) => {
    if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
    const host = req.get('host');
    return host ? `${req.protocol}://${host}` : '';
  };

  admin.get('/export.csv', async (req, res) => {
    const week = Number(req.query.week) || null;
    const csv = exporter.toCsv(await store.readResponses(), week, reqOrigin(req));
    const name = `kiahk-responses-${week ? `week${week}-` : ''}${backup.todayKey()}.csv`;
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` });
    res.send(csv);
  });

  const weekTitles = (content) => Object.fromEntries(store.WEEK_NUMBERS.map((n) => [n, content.weeks[n].title]));

  admin.get('/export.xlsx', async (req, res, next) => {
    try {
      const week = Number(req.query.week) || null;
      let list = await store.readResponses();
      if (week) list = list.filter((r) => r.week === week);
      const buf = await exporter.toXlsx(list, weekTitles(await store.getContent()), reqOrigin(req));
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

  admin.get('/backups', async (req, res) => res.json({ keepDays: backup.KEEP_DAYS, backups: await backup.listBackups() }));

  admin.post('/backups', async (req, res) => {
    const day = await backup.runBackup();
    res.json({ ok: true, day });
  });

  admin.get('/backups/:day', async (req, res) => {
    const text = await backup.readBackupText(req.params.day);
    if (!text) return res.status(404).json({ error: 'Backup not found.' });
    res.set({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="kiahk-backup-${req.params.day}.json"`,
    });
    res.send(text);
  });

  admin.get('/backups/:day/xlsx', async (req, res, next) => {
    try {
      const data = await backup.readBackup(req.params.day);
      if (!data) return res.status(404).json({ error: 'Backup not found.' });
      const buf = await exporter.toXlsx(data.responses || [], weekTitles(data.content), reqOrigin(req));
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
  admin.post('/backups/:day/restore-quizzes', json, async (req, res) => {
    if ((req.body || {}).confirm !== 'RESTORE') return res.status(400).json({ error: 'Type RESTORE to confirm.' });
    const data = await backup.readBackup(req.params.day);
    if (!data || !data.content || !data.content.weeks) return res.status(404).json({ error: 'Backup not found.' });
    // Keep a copy of the current quizzes first, so the restore itself can be undone.
    await store.storage.writeRestorePoint(
      JSON.stringify({ createdAt: new Date().toISOString(), content: await store.getContent() }),
    );
    await store.updateContent(() => data.content);
    res.json({ ok: true });
  });

  app.use('/api/admin', admin);

  /* Daily backup job on Vercel (see "crons" in vercel.json). Only refreshes today's backup, so it is harmless. */
  app.get('/api/cron/backup', async (req, res) => {
    const want = process.env.CRON_SECRET;
    if (want && req.get('authorization') !== `Bearer ${want}`) return res.status(401).json({ error: 'Not allowed.' });
    const day = await backup.refreshIfStale(30 * 60 * 1000);
    res.json({ ok: true, refreshed: day });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  /* ---------------- uploaded pictures & voice recordings ---------------- */
  const UPLOAD_NAME = /^[a-f0-9]{24}\.(jpg|png|gif|webp|webm|ogg|m4a)$/;
  const UPLOAD_MIME = {
    jpg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    webm: 'audio/webm',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
  };
  app.get('/uploads/:name', async (req, res) => {
    const m = UPLOAD_NAME.exec(req.params.name);
    const data = m ? await store.storage.readUpload(req.params.name) : null;
    if (!data) return res.status(404).send('Not found');
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    res.set({
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      'Content-Type': UPLOAD_MIME[m[1]] || 'application/octet-stream',
    });
    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), buf.length - 1) : buf.length - 1;
        if (start >= 0 && start <= end && end < buf.length) {
          res.status(206).set({
            'Content-Range': `bytes ${start}-${end}/${buf.length}`,
            'Content-Length': String(end - start + 1),
          });
          return res.send(buf.subarray(start, end + 1));
        }
      }
      return res.status(416).set('Content-Range', `bytes */${buf.length}`).end();
    }
    res.set('Content-Length', String(buf.length));
    res.send(buf);
  });

  if (pages) pages(app);

  app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That file is too big.' });
    if (err.status === 404) return res.status(404).send('Not found');
    console.error(err);
    if (err.expose && err.status) return res.status(err.status).json({ error: err.message });
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}

module.exports = { createApp };

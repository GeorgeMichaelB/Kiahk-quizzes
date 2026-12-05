'use strict';
/*
 * Runs Kiahk Quizzes as a normal Node server: `npm run dev` while developing, `npm start` for real use.
 * (On Vercel, api/index.js is used instead and Vercel serves the pages.)
 */
const path = require('path');
const fs = require('fs');

const store = require('./lib/store');
const backup = require('./lib/backup');
const linkPreview = require('./lib/link-preview');
const { createApp } = require('./lib/app');

const DEV = process.argv.includes('--dev');

/* ---------------- link preview (WhatsApp, Facebook, Telegram …) ---------------- */
async function withLinkPreview(html, req) {
  // Already filled in at build time (PUBLIC_URL or Vercel set): nothing left to do.
  if (!html.includes('__OG_')) return html;
  let title = linkPreview.SITE_TITLE;
  const m = /^\/week\/([1-4])\/?$/.exec(req.path);
  if (m) {
    try {
      const week = (await store.getContent()).weeks[m[1]];
      if (week && week.enabled && week.title) title = `${week.title} · مسابقات كيهك 🌟`;
    } catch {
      // keep the general title
    }
  }
  const origin = linkPreview.originFromEnv() || `${req.protocol}://${req.get('host')}`;
  return linkPreview.fillPreview(html, { origin, path: req.path, title });
}

/* ---------------- the React pages ---------------- */
async function start() {
  let pages;
  if (DEV) {
    // Development: Vite serves the React app with instant reload, on the same port as the API.
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
    pages = (app) => {
      app.use(vite.middlewares);
      app.get('/{*page}', async (req, res, next) => {
        try {
          const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
          const html = await vite.transformIndexHtml(req.originalUrl, raw);
          res.type('html').send(await withLinkPreview(html, req));
        } catch (err) {
          vite.ssrFixStacktrace(err);
          next(err);
        }
      });
    };
  } else {
    const dist = path.join(__dirname, 'dist');
    if (!fs.existsSync(path.join(dist, 'index.html'))) {
      console.error('\nThe app has not been built yet. Run "npm run build" first (or use "npm run dev" while developing).\n');
      process.exit(1);
    }
    const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    pages = (app) => {
      app.use(require('express').static(dist, { maxAge: '1h', index: false }));
      // Every other page (/, /week/2, /admin …) is handled by React.
      app.get('/{*page}', async (req, res) => {
        res.set('Cache-Control', 'no-cache');
        res.type('html').send(await withLinkPreview(shell, req));
      });
    };
  }

  const app = createApp({ dev: DEV, pages });
  await store.storage.init();
  backup.start();
  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, () => {
    console.log(`\n  🌟 Kiahk Quizzes is running${DEV ? ' (development)' : ''}`);
    console.log(`     Open: http://localhost:${PORT}`);
    console.log(`     Admin: http://localhost:${PORT}/admin`);
    console.log(`     Data: ${store.storage.where}\n`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});

'use strict';
// Link preview for WhatsApp, Facebook, Telegram …: fills the __OG_*__ placeholders in index.html.
// Used by server.js (on every page request) and by vite.config.mjs (at build time, for static hosts like Vercel).

const SITE_TITLE = 'Kiahk Quizzes · مسابقات شهر كيهك 🌟';
const VERSE = '«أَنَّهُ وُلِدَ لَكُمُ الْيَوْمَ فِي مَدِينَةِ دَاوُدَ مُخَلِّصٌ هُوَ الْمَسِيحُ الرَّبُّ» (لوقا 2: 11)';
const SITE_DESC = `${VERSE} 🎄 ادخل وحل مسابقة الأسبوع واعرف درجتك! Solve this week’s Kiahk quiz ⭐`;
const IMAGE_VERSION = 3; // raise this after changing public/og-image.jpg so WhatsApp fetches the new picture

function escapeAttr(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** The site's address from the environment: PUBLIC_URL, or the production address Vercel gives the build. */
function originFromEnv(env = process.env) {
  if (env.PUBLIC_URL) return env.PUBLIC_URL.replace(/\/+$/, '');
  const host = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  return host ? `https://${host}` : '';
}

function fillPreview(html, { origin, path = '/', title = SITE_TITLE }) {
  const values = {
    __OG_TITLE__: title,
    __OG_DESC__: SITE_DESC,
    __OG_URL__: origin + path,
    __OG_IMAGE__: `${origin}/og-image.jpg?v=${IMAGE_VERSION}`,
  };
  return html.replace(/__OG_[A-Z]+__/g, (key) => escapeAttr(values[key] ?? ''));
}

module.exports = { SITE_TITLE, SITE_DESC, originFromEnv, fillPreview };

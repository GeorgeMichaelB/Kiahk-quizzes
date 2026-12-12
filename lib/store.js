'use strict';
/*
 * Data storage. Where the data lives:
 *  - a Postgres database when DATABASE_URL / POSTGRES_URL (see findDatabaseUrl) is set, e.g. a free Neon database on Vercel
 *  - otherwise files in DATA_DIR (default ./data), see storage/file.js
 */
const path = require('path');
const crypto = require('crypto');
const { cleanRichText, cleanBoxStyle } = require('./richtext');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));

/**
 * The Postgres address. Vercel's Neon integration sets DATABASE_URL and POSTGRES_URL, or names like
 * STORAGE_URL / MYDB_DATABASE_URL when a custom prefix was chosen while connecting the database.
 */
function findDatabaseUrl(env = process.env) {
  const isPg = (v) => typeof v === 'string' && /^postgres(ql)?:\/\//i.test(v.trim());
  for (const key of ['DATABASE_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL', 'POSTGRES_PRISMA_URL']) if (isPg(env[key])) return env[key].trim();
  for (const [key, value] of Object.entries(env)) {
    if (/_URL$/.test(key) && !/UNPOOLED|NON_POOLING|NO_SSL/.test(key) && isPg(value)) return value.trim();
  }
  return '';
}
const DATABASE_URL = findDatabaseUrl();

/** Vercel / AWS Lambda: no disk that keeps files. */
const SERVERLESS = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_URL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT,
);

const WEEK_NUMBERS = [1, 2, 3, 4];
const ARABIC_ORDINALS = ['الأول', 'الثاني', 'الثالث', 'الرابع'];

const NO_DATABASE =
  'The database is not connected yet. In Vercel open the project → Storage → create a Neon (Postgres) database and connect it to this project, then redeploy.';

/** Storage that answers every call with a clear error (instead of crashing the whole server). */
function unavailable(message, kind = 'none') {
  const fail = async () => {
    const err = new Error(message);
    err.status = 503;
    err.expose = true;
    throw err;
  };
  return new Proxy({ kind, where: 'no database', problem: message }, { get: (t, k) => (k in t ? t[k] : fail) });
}

function openStorage() {
  if (DATABASE_URL) return require('./storage/postgres')(DATABASE_URL);
  if (SERVERLESS) return unavailable(NO_DATABASE);
  try {
    return require('./storage/file')(DATA_DIR);
  } catch (err) {
    // e.g. a read-only disk: report it on every request rather than crash at start-up.
    console.error('Cannot use the data folder:', err);
    return unavailable(`${NO_DATABASE} (The data folder cannot be used here: ${err.code || err.message}.)`, 'broken');
  }
}

const storage = openStorage();

function newId() {
  return crypto.randomBytes(6).toString('hex');
}

function defaultWeek(n) {
  return {
    enabled: false,
    title: `Week ${n} · الأسبوع ${ARABIC_ORDINALS[n - 1]}`,
    description: '',
    sections: [{ id: newId(), title: '', description: '', image: '', items: [] }],
    updatedAt: null,
  };
}

/** Fills in anything missing, e.g. a brand-new install or a file from an older version. */
function normalize(content) {
  const c = content && typeof content === 'object' && content.weeks ? content : { version: 1, classes: [], weeks: {} };
  for (const n of WEEK_NUMBERS) if (!c.weeks[n]) c.weeks[n] = defaultWeek(n);
  if (!Array.isArray(c.classes)) c.classes = [];
  return c;
}

async function getContent() {
  const c = await storage.readContent();
  return c ? normalize(c) : storage.updateContent((current) => normalize(current));
}

/** Changes the content safely: fn gets the current content and returns the new one. */
function updateContent(fn) {
  return storage.updateContent((current) => fn(normalize(current)));
}

/* ---------------- quiz validation / cleaning ---------------- */

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const isImageName = (v) => typeof v === 'string' && /^[a-f0-9]{24}\.(jpg|png|gif|webp)$/.test(v);
const isAudioName = (v) => typeof v === 'string' && /^[a-f0-9]{24}\.(webm|ogg|m4a)$/.test(v);

/** Takes whatever the admin page sent and returns a clean, safe week object. */
function cleanWeek(input, previous) {
  const week = {
    enabled: previous.enabled, // only changed through the open/close switch
    title: str(input.title, 200),
    description: str(input.description, 4000),
    sections: [],
    updatedAt: new Date().toISOString(),
  };
  const sections = Array.isArray(input.sections) ? input.sections.slice(0, 50) : [];
  const seen = new Set();
  const uniqueId = (id) => {
    let v = typeof id === 'string' && /^[a-z0-9]{1,24}$/i.test(id) ? id : newId();
    while (seen.has(v)) v = newId();
    seen.add(v);
    return v;
  };
  for (const s of sections) {
    const section = {
      id: uniqueId(s && s.id),
      title: str(s && s.title, 300),
      description: str(s && s.description, 4000),
      image: isImageName(s && s.image) ? s.image : '',
      items: [],
    };
    const items = Array.isArray(s && s.items) ? s.items.slice(0, 200) : [];
    for (const it of items) {
      if (!it || typeof it !== 'object') continue;
      const base = { id: uniqueId(it.id), type: it.type };
      if (it.type === 'image') {
        if (!isImageName(it.image)) continue;
        section.items.push({ ...base, image: it.image, caption: str(it.caption, 500) });
      } else if (it.type === 'video') {
        if (typeof it.videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(it.videoId)) continue;
        const start = Number.isInteger(it.start) && it.start > 0 ? Math.min(it.start, 86400) : 0;
        section.items.push({ ...base, videoId: it.videoId, start, caption: str(it.caption, 500) });
      } else if (it.type === 'text') {
        section.items.push({ ...base, html: cleanRichText(it.html), style: cleanBoxStyle(it.style) });
      } else if (it.type === 'mcq') {
        const options = (Array.isArray(it.options) ? it.options : []).slice(0, 12).map((o) => str(o, 500));
        let correct = Number.isInteger(it.correct) && it.correct >= 0 && it.correct < options.length ? it.correct : null;
        section.items.push({
          ...base,
          text: str(it.text, 2000),
          image: isImageName(it.image) ? it.image : '',
          options,
          correct,
          points: clampPoints(it.points),
          required: it.required !== false,
        });
      } else if (it.type === 'tf') {
        section.items.push({
          ...base,
          text: str(it.text, 2000),
          image: isImageName(it.image) ? it.image : '',
          correct: typeof it.correct === 'boolean' ? it.correct : null,
          points: clampPoints(it.points),
          required: it.required !== false,
        });
      } else if (it.type === 'audio') {
        section.items.push({
          ...base,
          text: str(it.text, 2000),
          image: isImageName(it.image) ? it.image : '',
          maxSeconds: clampMaxSeconds(it.maxSeconds),
          points: clampPoints(it.points),
          required: it.required !== false,
        });
      }
    }
    week.sections.push(section);
  }
  if (week.sections.length === 0) week.sections.push({ id: newId(), title: '', description: '', image: '', items: [] });
  return week;
}

function clampMaxSeconds(s) {
  const n = Math.round(Number(s));
  if (!Number.isFinite(n) || n < 10) return 60;
  return Math.min(120, n);
}

function clampPoints(p) {
  const n = Number(p);
  if (!Number.isFinite(n) || n < 0) return 1;
  return Math.min(100, Math.round(n * 2) / 2);
}

function cleanClasses(list) {
  const out = [];
  for (const c of Array.isArray(list) ? list : []) {
    const name = str(c, 100).trim();
    if (name && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 200);
}

/** Questions only (no picture / video blocks), in order, across all sections. */
function questionsOf(week) {
  const qs = [];
  for (const s of week.sections) {
    for (const it of s.items) if (it.type === 'mcq' || it.type === 'tf' || it.type === 'audio') qs.push(it);
  }
  return qs;
}

/** The version students receive: no correct answers inside. */
function publicWeek(week) {
  return {
    title: week.title,
    description: week.description,
    sections: week.sections.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      image: s.image,
      items: s.items.map((it) => {
        if (it.type === 'image' || it.type === 'video') return it;
        if (it.type === 'text') return { ...it, html: cleanRichText(it.html) }; // cleaned again on the way out
        const { correct, ...rest } = it;
        return rest;
      }),
    })),
  };
}

/* ---------------- responses (append-only) ---------------- */

const appendResponse = (record) => storage.appendResponse(record);
const readResponses = () => storage.readResponses();

module.exports = {
  DATA_DIR,
  WEEK_NUMBERS,
  storage,
  newId,
  isAudioName,
  getContent,
  updateContent,
  cleanWeek,
  cleanClasses,
  questionsOf,
  publicWeek,
  appendResponse,
  readResponses,
};

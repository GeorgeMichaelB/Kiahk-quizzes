'use strict';
/*
 * Data storage.
 *
 *  DATA_DIR/content.json      quizzes, week switches and class names (rewritten atomically on every save)
 *  DATA_DIR/responses.jsonl   one line per submitted quiz — APPEND-ONLY, the app never rewrites or deletes it
 *  DATA_DIR/uploads/          images uploaded by the admin (never deleted by the app)
 *  DATA_DIR/backups/          one full backup per day, last 30 days (see backup.js)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const RESPONSES_FILE = path.join(DATA_DIR, 'responses.jsonl');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

const WEEK_NUMBERS = [1, 2, 3, 4];
const ARABIC_ORDINALS = ['الأول', 'الثاني', 'الثالث', 'الرابع'];

for (const dir of [DATA_DIR, UPLOADS_DIR, BACKUPS_DIR]) fs.mkdirSync(dir, { recursive: true });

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

function defaultContent() {
  const weeks = {};
  for (const n of WEEK_NUMBERS) weeks[n] = defaultWeek(n);
  return { version: 1, classes: [], weeks };
}

/** Write a file so that a crash mid-write can never leave a half-written file behind. */
function writeFileAtomic(file, data) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}

let content = null;

function loadContent() {
  if (content) return content;
  if (fs.existsSync(CONTENT_FILE)) {
    content = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
    // Make sure all four weeks exist even if the file is from an older version.
    for (const n of WEEK_NUMBERS) if (!content.weeks[n]) content.weeks[n] = defaultWeek(n);
    if (!Array.isArray(content.classes)) content.classes = [];
  } else {
    content = defaultContent();
    writeFileAtomic(CONTENT_FILE, JSON.stringify(content, null, 2));
  }
  return content;
}

function getContent() {
  return loadContent();
}

function saveContent(next) {
  content = next;
  writeFileAtomic(CONTENT_FILE, JSON.stringify(content, null, 2));
}

/* ---------------- quiz validation / cleaning ---------------- */

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const isImageName = (v) => typeof v === 'string' && /^[a-f0-9]{24}\.(jpg|png|gif|webp)$/.test(v);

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
      }
    }
    week.sections.push(section);
  }
  if (week.sections.length === 0) week.sections.push({ id: newId(), title: '', description: '', image: '', items: [] });
  return week;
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

/** Questions only (no image blocks), in order, across all sections. */
function questionsOf(week) {
  const qs = [];
  for (const s of week.sections) for (const it of s.items) if (it.type === 'mcq' || it.type === 'tf') qs.push(it);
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
        if (it.type === 'image') return it;
        const { correct, ...rest } = it;
        return rest;
      }),
    })),
  };
}

/* ---------------- responses (append-only) ---------------- */

function appendResponse(record) {
  const line = JSON.stringify(record) + '\n';
  const fd = fs.openSync(RESPONSES_FILE, 'a');
  try {
    fs.writeSync(fd, line);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

function readResponses() {
  if (!fs.existsSync(RESPONSES_FILE)) return [];
  const out = [];
  const lines = fs.readFileSync(RESPONSES_FILE, 'utf8').split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      // A damaged line is skipped, never deleted; the raw file stays intact.
    }
  }
  return out;
}

module.exports = {
  DATA_DIR,
  UPLOADS_DIR,
  BACKUPS_DIR,
  RESPONSES_FILE,
  WEEK_NUMBERS,
  newId,
  writeFileAtomic,
  getContent,
  saveContent,
  cleanWeek,
  cleanClasses,
  questionsOf,
  publicWeek,
  appendResponse,
  readResponses,
};

'use strict';
/*
 * File storage, used when no database is connected (your own computer, a VPS, Railway/Render with a disk).
 *
 *  DATA_DIR/content.json      quizzes, week switches and class names (rewritten atomically on every save)
 *  DATA_DIR/responses.jsonl   one line per submitted quiz — APPEND-ONLY, the app never rewrites or deletes it
 *  DATA_DIR/uploads/          images uploaded by the admin (never deleted by the app)
 *  DATA_DIR/backups/          one full backup per day, last 30 days
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.json$/;

module.exports = function createFileStorage(dataDir) {
  const CONTENT_FILE = path.join(dataDir, 'content.json');
  const RESPONSES_FILE = path.join(dataDir, 'responses.jsonl');
  const UPLOADS_DIR = path.join(dataDir, 'uploads');
  const BACKUPS_DIR = path.join(dataDir, 'backups');
  const SECRET_FILE = path.join(dataDir, '.session-secret');
  for (const dir of [dataDir, UPLOADS_DIR, BACKUPS_DIR]) fs.mkdirSync(dir, { recursive: true });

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

  let content; // cached copy (this process is the only writer)
  function readContentSync() {
    if (content === undefined) content = fs.existsSync(CONTENT_FILE) ? JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8')) : null;
    return content;
  }

  function readResponsesSync() {
    if (!fs.existsSync(RESPONSES_FILE)) return [];
    const out = [];
    for (const line of fs.readFileSync(RESPONSES_FILE, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        out.push(JSON.parse(line));
      } catch {
        // A damaged line is skipped, never deleted; the raw file stays intact.
      }
    }
    return out;
  }

  const dayFile = (day) => path.join(BACKUPS_DIR, `${day}.json`);

  return {
    kind: 'files',
    where: dataDir,
    async init() {},

    async readContent() {
      return readContentSync();
    },
    // Synchronous inside, so two saves can never interleave.
    async updateContent(fn) {
      const next = fn(readContentSync());
      writeFileAtomic(CONTENT_FILE, JSON.stringify(next, null, 2));
      content = next;
      return next;
    },

    async appendResponse(record) {
      const fd = fs.openSync(RESPONSES_FILE, 'a');
      try {
        fs.writeSync(fd, JSON.stringify(record) + '\n');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
    },
    async readResponses() {
      return readResponsesSync();
    },

    async saveUpload(name, buf) {
      writeFileAtomic(path.join(UPLOADS_DIR, name), buf);
    },
    async readUpload(name) {
      try {
        return await fs.promises.readFile(path.join(UPLOADS_DIR, name));
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },

    async getSecret() {
      if (!fs.existsSync(SECRET_FILE)) writeFileAtomic(SECRET_FILE, crypto.randomBytes(32).toString('hex'));
      return fs.readFileSync(SECRET_FILE, 'utf8').trim();
    },

    async writeBackup(day, text) {
      writeFileAtomic(dayFile(day), text);
    },
    async readBackup(day) {
      return fs.existsSync(dayFile(day)) ? fs.readFileSync(dayFile(day), 'utf8') : null;
    },
    async backupUpdatedAt(day) {
      return fs.existsSync(dayFile(day)) ? fs.statSync(dayFile(day)).mtime : null;
    },
    /** Newest first. */
    async listBackups() {
      return fs
        .readdirSync(BACKUPS_DIR)
        .map((f) => f.match(DAY_FILE))
        .filter(Boolean)
        .map((m) => {
          const stat = fs.statSync(path.join(BACKUPS_DIR, m[0]));
          return { day: m[1], size: stat.size, updatedAt: stat.mtime.toISOString() };
        })
        .sort((a, b) => (a.day < b.day ? 1 : -1));
    },
    async pruneBackups(keep) {
      for (const b of (await this.listBackups()).slice(keep)) {
        try {
          fs.unlinkSync(dayFile(b.day));
        } catch {
          /* ignore */
        }
      }
    },
    async writeRestorePoint(text) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      writeFileAtomic(path.join(BACKUPS_DIR, `before-restore-${stamp}.json`), text);
    },
  };
};

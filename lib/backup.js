'use strict';
/*
 * Daily backups.
 *
 * Every hour the server writes a full snapshot (quizzes, classes and every response)
 * to backups/YYYY-MM-DD.json. Today's file keeps being refreshed through the day, so each
 * day's file ends up holding that day's final state. The 30 most recent days are kept.
 */
const fs = require('fs');
const path = require('path');
const store = require('./store');

const KEEP_DAYS = 30;
const TIME_ZONE = process.env.BACKUP_TIMEZONE || 'Africa/Cairo';
const NAME_RE = /^(\d{4}-\d{2}-\d{2})\.json$/;

function todayKey(date = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function snapshot() {
  return {
    app: 'kiahk-quizzes',
    createdAt: new Date().toISOString(),
    content: store.getContent(),
    responses: store.readResponses(),
  };
}

function runBackup() {
  const key = todayKey();
  const file = path.join(store.BACKUPS_DIR, `${key}.json`);
  store.writeFileAtomic(file, JSON.stringify(snapshot()));
  prune();
  return key;
}

function prune() {
  const days = listBackups().map((b) => b.day);
  for (const day of days.slice(KEEP_DAYS)) {
    try {
      fs.unlinkSync(path.join(store.BACKUPS_DIR, `${day}.json`));
    } catch {
      /* ignore */
    }
  }
}

/** Newest first. */
function listBackups() {
  return fs
    .readdirSync(store.BACKUPS_DIR)
    .map((f) => f.match(NAME_RE))
    .filter(Boolean)
    .map((m) => {
      const stat = fs.statSync(path.join(store.BACKUPS_DIR, m[0]));
      return { day: m[1], size: stat.size, updatedAt: stat.mtime.toISOString() };
    })
    .sort((a, b) => (a.day < b.day ? 1 : -1));
}

function backupPath(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const file = path.join(store.BACKUPS_DIR, `${day}.json`);
  return fs.existsSync(file) ? file : null;
}

function readBackup(day) {
  const file = backupPath(day);
  return file ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function start() {
  const safeRun = () => {
    try {
      runBackup();
    } catch (err) {
      console.error('Backup failed:', err);
    }
  };
  safeRun();
  setInterval(safeRun, 60 * 60 * 1000).unref();
}

module.exports = { start, runBackup, listBackups, backupPath, readBackup, todayKey, KEEP_DAYS };

'use strict';
/*
 * Daily backups.
 *
 * A full snapshot (quizzes, classes and every response) is saved as that day's backup and
 * refreshed through the day, so each day ends up holding its final state. The 30 most recent
 * days are kept. The Node server refreshes it every hour; on Vercel it is refreshed after
 * changes (at most once an hour) and by a daily scheduled job.
 */
const store = require('./store');

const KEEP_DAYS = 30;
const HOUR = 60 * 60 * 1000;
const TIME_ZONE = process.env.BACKUP_TIMEZONE || 'Africa/Cairo';
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayKey(date = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    date,
  );
}

async function runBackup() {
  const key = todayKey();
  const snapshot = {
    app: 'kiahk-quizzes',
    createdAt: new Date().toISOString(),
    content: await store.getContent(),
    responses: await store.readResponses(),
  };
  await store.storage.writeBackup(key, JSON.stringify(snapshot));
  await store.storage.pruneBackups(KEEP_DAYS);
  return key;
}

/** Refreshes today's backup if it is missing or older than maxAgeMs. Never throws. */
async function refreshIfStale(maxAgeMs = HOUR) {
  try {
    const at = await store.storage.backupUpdatedAt(todayKey());
    if (at && Date.now() - new Date(at).getTime() < maxAgeMs) return null;
    return await runBackup();
  } catch (err) {
    console.error('Backup failed:', err);
    return null;
  }
}

const listBackups = () => store.storage.listBackups();

/** The backup's JSON text, or null. */
async function readBackupText(day) {
  return DAY_RE.test(day) ? store.storage.readBackup(day) : null;
}

async function readBackup(day) {
  const text = await readBackupText(day);
  return text ? JSON.parse(text) : null;
}

/** For the long-running Node server: back up now and then every hour. */
function start() {
  const run = () => runBackup().catch((err) => console.error('Backup failed:', err));
  run();
  setInterval(run, HOUR).unref();
}

module.exports = { start, runBackup, refreshIfStale, listBackups, readBackupText, readBackup, todayKey, KEEP_DAYS };

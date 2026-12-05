'use strict';
/*
 * Admin sign-in.
 *
 * Default account: username "abaa.family", password "aba2×kiahk".
 * Because "×" is hard to type on many phones, "aba2xkiahk" (with a normal x) is accepted too.
 * Set ADMIN_USERNAME / ADMIN_PASSWORD on the server to change them (then only that exact password works).
 *
 * After sign-in the browser gets an HttpOnly cookie holding a signed token valid for 12 hours.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');

const USERNAME = process.env.ADMIN_USERNAME || 'abaa.family';
const PASSWORDS = process.env.ADMIN_PASSWORD ? [process.env.ADMIN_PASSWORD] : ['aba2×kiahk', 'aba2xkiahk'];
const COOKIE = 'kiahk_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;

// Secret used to sign session tokens; created once and kept in the data folder.
const SECRET_FILE = path.join(store.DATA_DIR, '.session-secret');
let secret = process.env.SESSION_SECRET;
if (!secret) {
  if (!fs.existsSync(SECRET_FILE)) store.writeFileAtomic(SECRET_FILE, crypto.randomBytes(32).toString('hex'));
  secret = fs.readFileSync(SECRET_FILE, 'utf8').trim();
}

const salt = crypto.randomBytes(16);
const hash = (s) => crypto.scryptSync(String(s).normalize('NFC'), salt, 32);
const USER_HASH = hash(USERNAME.toLowerCase());
const PASSWORD_HASHES = PASSWORDS.map(hash);

function checkCredentials(username, password) {
  const userOk = crypto.timingSafeEqual(hash(String(username || '').trim().toLowerCase()), USER_HASH);
  const p = hash(password || '');
  let passOk = false;
  for (const h of PASSWORD_HASHES) if (crypto.timingSafeEqual(p, h)) passOk = true;
  return userOk && passOk;
}

function sign(payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function issueToken() {
  const payload = Buffer.from(JSON.stringify({ u: USERNAME, exp: Date.now() + SESSION_MS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token) {
  if (typeof token !== 'string') return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

function setSessionCookie(req, res) {
  res.cookie(COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: req.secure,
    maxAge: SESSION_MS,
    path: '/',
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

function isAdmin(req) {
  return verifyToken(readCookie(req, COOKIE));
}

function requireAdmin(req, res, next) {
  if (isAdmin(req)) return next();
  res.status(401).json({ error: 'Please sign in as admin.' });
}

module.exports = { checkCredentials, setSessionCookie, clearSessionCookie, isAdmin, requireAdmin };

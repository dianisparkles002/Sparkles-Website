const crypto = require('node:crypto');
const rateLimit = require('express-rate-limit');
const config = require('../config');

const ADMIN_COOKIE = 'ds_admin_session';
const CSRF_COOKIE = 'ds_csrf';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function signValue(payload) {
  const sig = crypto.createHmac('sha256', config.SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedValue(token) {
  if (!token || typeof token !== 'string') return null;
  const idx = token.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac('sha256', config.SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return payload;
}

/**
 * Verify admin password against ADMIN_PASSWORD_HASH (scrypt `salt:hash`) or ADMIN_PASSWORD.
 */
function verifyAdminPassword(input) {
  if (!input || typeof input !== 'string') return false;

  if (config.ADMIN_PASSWORD_HASH && config.ADMIN_PASSWORD_HASH.includes(':')) {
    const [salt, storedHex] = config.ADMIN_PASSWORD_HASH.split(':');
    if (!salt || !storedHex) return false;
    const derived = crypto.scryptSync(input, salt, 64);
    const stored = Buffer.from(storedHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  if (config.ADMIN_PASSWORD) {
    const inputHash = crypto.createHash('sha256').update(input).digest();
    const expectedHash = crypto.createHash('sha256').update(config.ADMIN_PASSWORD).digest();
    return crypto.timingSafeEqual(inputHash, expectedHash);
  }

  return false;
}

function createAdminSessionCookie(res) {
  const payload = JSON.stringify({
    role: 'admin',
    user: 'Langat JM',
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex')
  });
  const encoded = Buffer.from(payload).toString('base64url');
  res.cookie(ADMIN_COOKIE, signValue(encoded), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && config.BASE_URL.startsWith('https://'),
    maxAge: SESSION_TTL_MS,
    path: '/'
  });
}

function clearAdminSessionCookie(res) {
  res.clearCookie(ADMIN_COOKIE, { path: '/' });
}

function isAdminAuthenticated(req) {
  const raw = req.cookies?.[ADMIN_COOKIE];
  const encoded = verifySignedValue(raw);
  if (!encoded) return false;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return data && data.role === 'admin' && typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req, res, next) {
  if (isAdminAuthenticated(req)) {
    req.isAdmin = true;
    return next();
  }
  if (req.headers.accept && req.headers.accept.includes('application/json')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return res.redirect('/admin/login');
}

/**
 * Double-submit HMAC-bound CSRF protection.
 * Generates a secret token inside an HttpOnly signed cookie and exposes a matching token to templates.
 */
function csrfMiddleware(req, res, next) {
  let rawSecret = verifySignedValue(req.cookies?.[CSRF_COOKIE]);
  if (!rawSecret) {
    rawSecret = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE, signValue(rawSecret), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production' && config.BASE_URL.startsWith('https://'),
      maxAge: SESSION_TTL_MS,
      path: '/'
    });
  }

  const csrfToken = signValue(rawSecret);
  res.locals.csrfToken = csrfToken;

  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  const submitted =
    (req.body && req.body._csrf) ||
    req.headers['x-csrf-token'] ||
    req.query._csrf;

  const verified = verifySignedValue(submitted);
  if (!verified || verified.length !== rawSecret.length || !crypto.timingSafeEqual(Buffer.from(verified), Buffer.from(rawSecret))) {
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.status(403).json({ error: 'Invalid or expired security token. Please refresh and try again.' });
    }
    return res.status(403).send('Invalid or expired security token. Please go back, refresh the page, and try again.');
  }

  return next();
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.'
});

const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).send('Too many requests submitted. Please wait a few minutes or call us directly.');
  }
});

module.exports = {
  verifyAdminPassword,
  createAdminSessionCookie,
  clearAdminSessionCookie,
  isAdminAuthenticated,
  requireAdmin,
  csrfMiddleware,
  loginLimiter,
  publicFormLimiter
};

const path = require('node:path');
const crypto = require('node:crypto');

const ROOT_DIR = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');

let sessionSecret = process.env.SESSION_SECRET;
let usingEphemeralSecret = false;
if (!sessionSecret || sessionSecret.length < 16 || sessionSecret.includes('replace-with-a-long-random')) {
  if (process.env.NODE_ENV === 'production') {
    console.warn('[SECURITY WARNING] SESSION_SECRET is missing or default. Generating a temporary secret for this run; set SESSION_SECRET in .env for persistent sessions.');
  }
  sessionSecret = crypto.randomBytes(32).toString('hex');
  usingEphemeralSecret = true;
}

module.exports = {
  ROOT_DIR,
  DATA_DIR,
  UPLOADS_DIR,
  DB_PATH: path.join(DATA_DIR, 'diani_sparkles.sqlite'),
  PORT: Number(process.env.PORT) || 3000,
  BASE_URL: (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH || '',
  SESSION_SECRET: sessionSecret,
  USING_EPHEMERAL_SECRET: usingEphemeralSecret,
  MAX_UPLOAD_BYTES: 12 * 1024 * 1024, // 12 MB per image
  SMTP: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || ''
  }
};

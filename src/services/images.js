const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
const config = require('../config');

const MEDIA_DIR = path.join(config.UPLOADS_DIR, 'media');
const LOGO_DIR = path.join(config.UPLOADS_DIR, 'logo');
const SEED_DIR = path.join(config.UPLOADS_DIR, 'seed');
const MENU_DIR = path.join(config.UPLOADS_DIR, 'menu');

fs.mkdirSync(MEDIA_DIR, { recursive: true });
fs.mkdirSync(LOGO_DIR, { recursive: true });
fs.mkdirSync(SEED_DIR, { recursive: true });
fs.mkdirSync(MENU_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
]);

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif']);

function assertValidUploadFile(file) {
  if (!file || !file.buffer) {
    throw new Error('No image file provided.');
  }
  if (file.size > config.MAX_UPLOAD_BYTES) {
    throw new Error('Image exceeds the 12 MB maximum size.');
  }
  if (!ALLOWED_MIME.has((file.mimetype || '').toLowerCase())) {
    throw new Error('Unsupported file type. Please upload a JPEG, PNG, WebP, GIF, or AVIF image.');
  }
}

/**
 * Resize and convert an uploaded image buffer into WebP variants:
 * - Main image: max 1920px wide (quality 82)
 * - Mobile hero/medium image: max 960px wide (quality 80)
 * - Thumbnail: max 600px wide (quality 78)
 */
async function processUploadedImage(file, { generateMobile = true } = {}) {
  assertValidUploadFile(file);

  const image = sharp(file.buffer, { failOn: 'error' }).rotate();
  const metadata = await image.metadata();
  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new Error('File contents do not appear to be a valid image.');
  }

  const id = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const mainName = `${id}.webp`;
  const thumbName = `${id}-thumb.webp`;
  const mobileName = `${id}-mobile.webp`;

  await image
    .clone()
    .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(MEDIA_DIR, mainName));

  await image
    .clone()
    .resize({ width: 600, height: 600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(path.join(MEDIA_DIR, thumbName));

  let mobileUrl = '';
  if (generateMobile) {
    await image
      .clone()
      .resize({ width: 960, height: 960, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(MEDIA_DIR, mobileName));
    mobileUrl = `/uploads/media/${mobileName}`;
  }

  return {
    imageUrl: `/uploads/media/${mainName}`,
    thumbUrl: `/uploads/media/${thumbName}`,
    mobileUrl
  };
}

/**
 * Process uploaded logo and generate favicon sizes.
 */
async function processLogoUpload(file) {
  assertValidUploadFile(file);

  const image = sharp(file.buffer, { failOn: 'error' }).rotate();
  const metadata = await image.metadata();
  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new Error('File contents do not appear to be a valid image.');
  }

  const stamp = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const logoName = `logo-${stamp}.webp`;
  const fav32Name = `favicon-32-${stamp}.png`;
  const fav192Name = `favicon-192-${stamp}.png`;

  await image
    .clone()
    .resize({ width: 600, height: 240, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(path.join(LOGO_DIR, logoName));

  await image
    .clone()
    .resize({ width: 32, height: 32, fit: 'contain', background: { r: 7, g: 26, b: 47, alpha: 0 } })
    .png()
    .toFile(path.join(LOGO_DIR, fav32Name));

  await image
    .clone()
    .resize({ width: 192, height: 192, fit: 'contain', background: { r: 7, g: 26, b: 47, alpha: 0 } })
    .png()
    .toFile(path.join(LOGO_DIR, fav192Name));

  return {
    logoUrl: `/uploads/logo/${logoName}`,
    favicon32Url: `/uploads/logo/${fav32Name}`,
    favicon192Url: `/uploads/logo/${fav192Name}`
  };
}

/**
 * Store an uploaded menu PDF. Accepts only files that start with the PDF signature.
 */
function saveMenuPdf(file) {
  if (!file || !file.buffer) {
    throw new Error('Please choose a PDF file.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('PDF is too large. Maximum size is 20 MB.');
  }
  const header = file.buffer.subarray(0, 5).toString('utf8');
  const name = String(file.originalname || '').toLowerCase();
  const mime = String(file.mimetype || '').toLowerCase();
  if (header !== '%PDF-' || (!mime.includes('pdf') && !name.endsWith('.pdf'))) {
    throw new Error('Please upload a PDF file.');
  }

  const stamp = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const filename = `menu-${stamp}.pdf`;
  fs.writeFileSync(path.join(MENU_DIR, filename), file.buffer);
  return { pdfUrl: `/uploads/menu/${filename}` };
}

/**
 * Delete previously uploaded local files safely (confined strictly to UPLOADS_DIR).
 */
function deleteUploadedUrls(urls) {
  for (const urlPath of urls) {
    if (!urlPath || typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) continue;
    const relative = urlPath.replace(/^\/uploads\//, '');
    const resolved = path.resolve(config.UPLOADS_DIR, relative);
    if (!resolved.startsWith(config.UPLOADS_DIR + path.sep)) continue;
    try {
      if (fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    } catch (err) {
      console.warn('Could not delete file:', resolved, err.message);
    }
  }
}

/**
 * Create clean coastal gradient placeholder WebP assets for seed content.
 */
async function generateSeedPlaceholder(slug, { width = 1200, height = 800, topColor = '#071A2F', midColor = '#133B5C', accentColor = '#D4A843', motif = 'horizon' } = {}) {
  const mainPath = path.join(SEED_DIR, `${slug}.webp`);
  const thumbPath = path.join(SEED_DIR, `${slug}-thumb.webp`);
  const mobilePath = path.join(SEED_DIR, `${slug}-mobile.webp`);

  let motifSvg = '';
  if (motif === 'sun') {
    motifSvg = `
      <circle cx="${Math.round(width * 0.72)}" cy="${Math.round(height * 0.36)}" r="${Math.round(height * 0.14)}" fill="${accentColor}" opacity="0.28" />
      <circle cx="${Math.round(width * 0.72)}" cy="${Math.round(height * 0.36)}" r="${Math.round(height * 0.09)}" fill="${accentColor}" opacity="0.45" />
    `;
  } else if (motif === 'dish') {
    motifSvg = `
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.5)}" r="${Math.round(height * 0.24)}" fill="none" stroke="${accentColor}" stroke-width="4" opacity="0.35" />
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.5)}" r="${Math.round(height * 0.18)}" fill="${accentColor}" opacity="0.14" />
    `;
  } else {
    motifSvg = `
      <path d="M0,${Math.round(height * 0.72)} Q${Math.round(width * 0.25)},${Math.round(height * 0.65)} ${Math.round(width * 0.5)},${Math.round(height * 0.72)} T${width},${Math.round(height * 0.7)} L${width},${height} L0,${height} Z" fill="${accentColor}" opacity="0.14" />
      <path d="M0,${Math.round(height * 0.8)} Q${Math.round(width * 0.3)},${Math.round(height * 0.74)} ${Math.round(width * 0.6)},${Math.round(height * 0.82)} T${width},${Math.round(height * 0.79)} L${width},${height} L0,${height} Z" fill="#FFFFFF" opacity="0.06" />
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${topColor}" />
          <stop offset="58%" stop-color="${midColor}" />
          <stop offset="100%" stop-color="${accentColor}" stop-opacity="0.72" />
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)" />
      ${motifSvg}
    </svg>
  `.trim();

  const img = sharp(Buffer.from(svg));
  await img.clone().webp({ quality: 84 }).toFile(mainPath);
  await img.clone().resize({ width: 600, height: 400, fit: 'inside' }).webp({ quality: 80 }).toFile(thumbPath);
  await img.clone().resize({ width: 900, height: 600, fit: 'inside' }).webp({ quality: 82 }).toFile(mobilePath);

  return {
    imageUrl: `/uploads/seed/${slug}.webp`,
    thumbUrl: `/uploads/seed/${slug}-thumb.webp`,
    mobileUrl: `/uploads/seed/${slug}-mobile.webp`
  };
}

/**
 * Normalize an image URL, specifically from Google Drive.
 */
function normalizeGoogleDriveImageUrl(rawUrl) {
  const original = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(original)) {
    throw new Error('Please enter a complete image URL starting with http:// or https://');
  }

  let normalized = original;
  try {
    const parsed = new URL(original);
    const allowedDriveHosts = new Set(['drive.google.com', 'docs.google.com', 'lh3.googleusercontent.com']);
    if (!allowedDriveHosts.has(parsed.hostname.toLowerCase())) {
      throw new Error('Only Google Drive image URLs are allowed.');
    }
    let fileId = parsed.searchParams.get('id');
    if (!fileId) {
      const match = parsed.pathname.match(/\/d\/([^/]+)/);
      if (match) fileId = match[1];
    }
    if (allowedDriveHosts.has(parsed.hostname.toLowerCase()) && fileId) {
      normalized = `https://drive.google.com/uc?export=view&id=${encodeURIComponent(fileId)}`;
    }
  } catch {
    throw new Error('The image URL is invalid.');
  }

  return normalized;
}

module.exports = {
  processUploadedImage,
  processLogoUpload,
  saveMenuPdf,
  deleteUploadedUrls,
  generateSeedPlaceholder,
  normalizeGoogleDriveImageUrl
};

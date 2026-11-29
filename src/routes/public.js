const express = require('express');
const { db, getSettings } = require('../db');
const { getTranslations, pickLang, formatKes } = require('../i18n');
const {
  getTodayNairobiISO,
  getMenuGrouped,
  getFeaturedMenuItems,
  getRooftopDrinks,
  getEventsSplit,
  getHeroPicture,
  getVisiblePictures,
  getVisibleRooms,
  getVisibleCarWashServices,
  buildWhatsAppUrl,
  buildTelHref,
  formatEventDate
} = require('../services/data');
const { getBaseUrl, buildJsonLd } = require('../services/seo');
const { publicFormLimiter } = require('../middleware/security');
const { sendEnquiryNotification } = require('../services/mailer');

const router = express.Router();

function resolveLang(req) {
  const q = req.query.lang;
  if (q === 'sw' || q === 'en') return q;
  const c = req.cookies?.ds_lang;
  if (c === 'sw' || c === 'en') return c;
  return 'en';
}

function buildPageLocals(req, activePage, titleKey, descKey) {
  const lang = resolveLang(req);
  const t = getTranslations(lang);
  const settings = getSettings();
  const heroPic = getHeroPicture();
  if (heroPic) {
    settings._heroImageUrl = heroPic.image_url;
  }

  const baseUrl = getBaseUrl(settings, req);
  const cleanPath = req.path === '/' ? '/' : req.path;
  const hreflangEn = `${baseUrl}${cleanPath}`;
  const hreflangSw = `${baseUrl}${cleanPath}?lang=sw`;
  const canonicalUrl = lang === 'sw' ? hreflangSw : hreflangEn;
  const ogImage = heroPic ? `${baseUrl}${heroPic.image_url}` : (settings.logo_url ? `${baseUrl}${settings.logo_url}` : '');

  const menuGrouped = activePage === 'home' || activePage === 'menu' ? getMenuGrouped() : [];
  const jsonLd = activePage === 'home' || activePage === 'menu' || activePage === 'contact'
    ? buildJsonLd(settings, menuGrouped.length ? menuGrouped : getMenuGrouped(), baseUrl, lang)
    : null;

  return {
    lang,
    t,
    settings,
    heroPic,
    activePage,
    currentPath: req.originalUrl || '/',
    pageTitle: t.seo[titleKey] || 'Diani Sparkles',
    pageDesc: t.seo[descKey] || '',
    canonicalUrl,
    hreflangEn,
    hreflangSw,
    ogImage,
    jsonLd,
    pickLang,
    formatKes,
    formatEventDate,
    buildWhatsAppUrl,
    telHref: buildTelHref(settings.phone),
    waHref: buildWhatsAppUrl(settings.whatsapp),
    todayISO: getTodayNairobiISO(),
    tomorrowISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  };
}

// Language switcher
router.get('/lang/:lang', (req, res) => {
  const chosen = req.params.lang === 'sw' ? 'sw' : 'en';
  res.cookie('ds_lang', chosen, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax', path: '/' });
  let redirectTo = typeof req.query.redirect === 'string' && req.query.redirect.startsWith('/') && !req.query.redirect.startsWith('//')
    ? req.query.redirect
    : '/';
  const [pathname, rawQs] = redirectTo.split('?');
  const params = new URLSearchParams(rawQs || '');
  if (chosen === 'sw') {
    params.set('lang', 'sw');
  } else {
    params.delete('lang');
  }
  const qs = params.toString();
  res.redirect(qs ? `${pathname}?${qs}` : pathname);
});

router.get('/', (req, res) => {
  const locals = buildPageLocals(req, 'home', 'homeTitle', 'homeDesc');
  const featuredItems = getFeaturedMenuItems(6);
  const { upcoming } = getEventsSplit();
  const galleryPreview = getVisiblePictures(null, 6);
  res.render('public/home', {
    ...locals,
    featuredItems,
    upcomingEvents: upcoming,
    galleryPreview
  });
});

router.get('/menu', (req, res) => {
  const locals = buildPageLocals(req, 'menu', 'menuTitle', 'menuDesc');
  const menuGrouped = getMenuGrouped();
  res.render('public/menu', { ...locals, menuGrouped });
});

router.get('/rooftop', (req, res) => {
  const locals = buildPageLocals(req, 'rooftop', 'rooftopTitle', 'rooftopDesc');
  const rooftopPhotos = getVisiblePictures('rooftop');
  const rooftopDrinks = getRooftopDrinks(6);
  res.render('public/rooftop', { ...locals, rooftopPhotos, rooftopDrinks });
});

router.get('/rooms', (req, res) => {
  const locals = buildPageLocals(req, 'rooms', 'roomsTitle', 'roomsDesc');
  const rooms = getVisibleRooms();
  res.render('public/rooms', { ...locals, rooms, formError: null });
});

router.get('/events', (req, res) => {
  const locals = buildPageLocals(req, 'events', 'eventsTitle', 'eventsDesc');
  const { upcoming, past } = getEventsSplit();
  res.render('public/events', { ...locals, upcoming, past });
});

router.get('/gallery', (req, res) => {
  const locals = buildPageLocals(req, 'gallery', 'galleryTitle', 'galleryDesc');
  const pictures = getVisiblePictures();
  res.render('public/gallery', { ...locals, pictures });
});

router.get('/car-wash', (req, res) => {
  const locals = buildPageLocals(req, 'car-wash', 'carWashTitle', 'carWashDesc');
  const services = getVisibleCarWashServices();
  res.render('public/car-wash', { ...locals, services });
});

router.get('/contact', (req, res) => {
  const locals = buildPageLocals(req, 'contact', 'contactTitle', 'contactDesc');
  res.render('public/contact', locals);
});

router.get('/reservations', (req, res) => {
  const q = req.query.lang === 'sw' ? '?lang=sw' : '';
  res.redirect(`/${q}#reserve`);
});

// Table Reservation Submission
router.post('/reservations', publicFormLimiter, async (req, res) => {
  const lang = req.body.lang === 'sw' ? 'sw' : resolveLang(req);
  const t = getTranslations(lang);
  const settings = getSettings();

  // Honeypot spam trap
  if (req.body.website && String(req.body.website).trim() !== '') {
    return res.status(200).send('OK');
  }

  const name = String(req.body.name || '').trim().slice(0, 120);
  const phone = String(req.body.phone || '').trim().slice(0, 40);
  const date = String(req.body.date || '').trim().slice(0, 20);
  const time = String(req.body.time || '').trim().slice(0, 20);
  const guests = Math.max(1, Math.min(100, parseInt(req.body.guests, 10) || 1));
  const message = String(req.body.notes || '').trim().slice(0, 800);

  if (!name || !phone || !date || !time) {
    return res.status(400).send(t.reservation.errorRequired);
  }

  db.prepare(`
    INSERT INTO enquiries (type, name, phone, date, time, guests, message, status, lang)
    VALUES ('table', ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(name, phone, date, time, guests, message, lang);

  const enquiry = { type: 'table', name, phone, date, time, guests, message };
  sendEnquiryNotification(settings, enquiry);

  const waText = [
    t.reservation.waConfirmPrefix,
    `${t.reservation.name}: ${name}`,
    `${t.reservation.phone}: ${phone}`,
    `${t.reservation.date}: ${date} ${time}`,
    `${t.reservation.guests}: ${guests}`,
    message ? `${t.reservation.notes}: ${message}` : ''
  ].filter(Boolean).join('\n');

  const locals = buildPageLocals(req, 'contact', 'contactTitle', 'contactDesc');
  return res.render('public/reservation-thanks', {
    ...locals,
    lang,
    t,
    enquiry,
    confirmWaUrl: buildWhatsAppUrl(settings.whatsapp, waText)
  });
});

// Room Enquiry Submission
router.post('/rooms/enquiry', publicFormLimiter, async (req, res) => {
  const lang = req.body.lang === 'sw' ? 'sw' : resolveLang(req);
  const t = getTranslations(lang);
  const settings = getSettings();

  // Honeypot spam trap
  if (req.body.website && String(req.body.website).trim() !== '') {
    return res.status(200).send('OK');
  }

  const roomId = parseInt(req.body.room_id, 10) || null;
  const room = roomId ? db.prepare('SELECT * FROM rooms WHERE id = ?').get(roomId) : null;
  const roomName = room ? pickLang(room, 'name', lang) : '';

  const name = String(req.body.name || '').trim().slice(0, 120);
  const phone = String(req.body.phone || '').trim().slice(0, 40);
  const checkIn = String(req.body.check_in || '').trim().slice(0, 20);
  const checkOut = String(req.body.check_out || '').trim().slice(0, 20);
  const guests = Math.max(1, Math.min(30, parseInt(req.body.guests, 10) || 1));
  const message = String(req.body.message || '').trim().slice(0, 800);

  if (!name || !phone || !checkIn || !checkOut) {
    const locals = buildPageLocals(req, 'rooms', 'roomsTitle', 'roomsDesc');
    return res.status(400).render('public/rooms', {
      ...locals,
      rooms: getVisibleRooms(),
      formError: t.rooms.errorRequired
    });
  }

  db.prepare(`
    INSERT INTO enquiries (type, name, phone, check_in, check_out, guests, room_id, room_name, message, status, lang)
    VALUES ('room', ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(name, phone, checkIn, checkOut, guests, room ? room.id : null, roomName, message, lang);

  const enquiry = {
    type: 'room',
    name,
    phone,
    check_in: checkIn,
    check_out: checkOut,
    guests,
    room_name: roomName,
    message
  };
  sendEnquiryNotification(settings, enquiry);

  const waText = [
    t.rooms.waConfirmPrefix,
    roomName ? `${t.rooms.enquiryFor}: ${roomName}` : '',
    `${t.rooms.name}: ${name}`,
    `${t.rooms.phone}: ${phone}`,
    `${t.rooms.checkIn}: ${checkIn}`,
    `${t.rooms.checkOut}: ${checkOut}`,
    `${t.rooms.guests}: ${guests}`,
    message ? `${t.rooms.message}: ${message}` : ''
  ].filter(Boolean).join('\n');

  const locals = buildPageLocals(req, 'rooms', 'roomsTitle', 'roomsDesc');
  return res.render('public/room-thanks', {
    ...locals,
    lang,
    t,
    enquiry,
    confirmWaUrl: buildWhatsAppUrl(settings.whatsapp, waText)
  });
});

// SEO: sitemap.xml & robots.txt
router.get('/sitemap.xml', (req, res) => {
  const settings = getSettings();
  const baseUrl = getBaseUrl(settings, req);
  const paths = ['/', '/menu', '/rooftop', '/rooms', '/events', '/gallery', '/car-wash', '/contact'];
  const urls = [];
  for (const p of paths) {
    urls.push(`
  <url>
    <loc>${baseUrl}${p}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}${p}" />
    <xhtml:link rel="alternate" hreflang="sw" href="${baseUrl}${p}?lang=sw" />
    <changefreq>weekly</changefreq>
  </url>`);
  }
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}
</urlset>`);
});

router.get('/robots.txt', (req, res) => {
  const settings = getSettings();
  const baseUrl = getBaseUrl(settings, req);
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

router.get('/health', (_req, res) => {
  res.json({ ok: true });
});

module.exports = { router, buildPageLocals };

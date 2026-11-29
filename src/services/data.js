const { db } = require('../db');
const { pickLang } = require('../i18n');

function safeJsonParse(str, fallback) {
  try {
    const parsed = JSON.parse(str);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function getTodayNairobiISO() {
  // Africa/Nairobi is UTC+3 year-round
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(now); // YYYY-MM-DD
}

function getCurrentTimeNairobi() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  return formatter.format(now); // HH:MM
}

function hydrateMenuItem(row) {
  const options = safeJsonParse(row.options_json, []);
  const tags = safeJsonParse(row.tags_json, []);
  const minOptionPrice = options.length > 0
    ? Math.min(...options.map((o) => Number(o.price_kes) || row.price_kes))
    : row.price_kes;
  return {
    ...row,
    options,
    tags,
    display_price_kes: options.length > 0 ? minOptionPrice : row.price_kes
  };
}

function getMenuGrouped() {
  const categories = db.prepare('SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC').all();
  const items = db.prepare('SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC').all().map(hydrateMenuItem);

  const byCat = new Map();
  for (const cat of categories) {
    byCat.set(cat.id, { ...cat, items: [] });
  }
  for (const item of items) {
    const bucket = byCat.get(item.category_id);
    if (bucket) bucket.items.push(item);
  }
  return Array.from(byCat.values());
}

function getFeaturedMenuItems(limit = 6) {
  const rows = db
    .prepare('SELECT * FROM menu_items WHERE featured_home = 1 ORDER BY available DESC, sort_order ASC, id ASC LIMIT ?')
    .all(limit);
  return rows.map(hydrateMenuItem);
}

function getRooftopDrinks(limit = 6) {
  const rows = db
    .prepare(`
      SELECT mi.* FROM menu_items mi
      JOIN menu_categories mc ON mc.id = mi.category_id
      WHERE lower(mc.name_en) LIKE '%drink%'
         OR lower(mc.name_en) LIKE '%cocktail%'
         OR lower(mc.name_en) LIKE '%beer%'
         OR lower(mc.name_en) LIKE '%cider%'
         OR lower(mc.name_en) LIKE '%wine%'
         OR lower(mc.name_en) LIKE '%coffee%'
         OR lower(mc.name_en) LIKE '%bar%'
         OR mi.tags_json LIKE '%alcohol%'
      ORDER BY mi.available DESC, mi.featured_home DESC, mi.sort_order ASC
      LIMIT ?
    `)
    .all(limit);
  return rows.map(hydrateMenuItem);
}

function getEventsSplit({ includeHidden = false } = {}) {
  const today = getTodayNairobiISO();
  const nowTime = getCurrentTimeNairobi();
  const sql = includeHidden
    ? 'SELECT * FROM events ORDER BY event_date ASC, start_time ASC, id ASC'
    : 'SELECT * FROM events WHERE published = 1 ORDER BY event_date ASC, start_time ASC, id ASC';
  const rows = db.prepare(sql).all();

  const upcoming = [];
  const past = [];

  for (const ev of rows) {
    const compareTime = ev.end_time || ev.start_time || '23:59';
    if (ev.event_date > today || (ev.event_date === today && compareTime >= nowTime)) {
      upcoming.push(ev);
    } else {
      past.push(ev);
    }
  }

  // Show most recent past events first
  past.sort((a, b) => (b.event_date + b.start_time).localeCompare(a.event_date + a.start_time));
  return { upcoming, past };
}

function getHeroPicture() {
  const hero = db.prepare('SELECT * FROM pictures WHERE is_hero = 1 AND visible = 1 ORDER BY id DESC LIMIT 1').get();
  if (hero) return hero;
  return db.prepare('SELECT * FROM pictures WHERE visible = 1 ORDER BY sort_order ASC, id ASC LIMIT 1').get() || null;
}

function getVisiblePictures(category = null, limit = null) {
  let sql = 'SELECT * FROM pictures WHERE visible = 1';
  const params = [];
  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY sort_order ASC, id ASC';
  if (limit) {
    sql += ' LIMIT ?';
    params.push(limit);
  }
  return db.prepare(sql).all(...params);
}

function getVisibleRooms() {
  return db.prepare('SELECT * FROM rooms WHERE visible = 1 ORDER BY sort_order ASC, id ASC').all();
}

function getVisibleCarWashServices() {
  return db.prepare('SELECT * FROM car_wash_services WHERE visible = 1 ORDER BY sort_order ASC, id ASC').all();
}

function buildWhatsAppUrl(whatsappNumber, text = '') {
  const cleaned = String(whatsappNumber || '').replace(/[^\d]/g, '');
  if (!cleaned) return '#';
  const base = `https://wa.me/${cleaned}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

function buildTelHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '#';
}

function formatEventDate(dateStr, lang) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat(lang === 'sw' ? 'sw-KE' : 'en-KE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(dateObj);
}

function sanitizeMenuDataForClient(grouped, lang) {
  return grouped.map((cat) => ({
    id: cat.id,
    name: pickLang(cat, 'name', lang),
    items: cat.items.map((item) => ({
      id: item.id,
      categoryId: item.category_id,
      name: pickLang(item, 'name', lang),
      shortDesc: pickLang(item, 'short_desc', lang),
      details: pickLang(item, 'details', lang),
      priceKes: item.price_kes,
      displayPriceKes: item.display_price_kes,
      portion: item.portion,
      tags: item.tags,
      badge: item.badge,
      available: Boolean(item.available),
      imageUrl: item.image_url,
      thumbUrl: item.thumb_url || item.image_url,
      options: item.options.map((opt, idx) => ({
        index: idx,
        label: lang === 'sw' && (opt.label_sw || '').trim() ? opt.label_sw.trim() : (opt.label_en || '').trim(),
        priceKes: Number(opt.price_kes) || item.price_kes
      }))
    }))
  }));
}

module.exports = {
  safeJsonParse,
  getTodayNairobiISO,
  hydrateMenuItem,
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
  formatEventDate,
  sanitizeMenuDataForClient
};

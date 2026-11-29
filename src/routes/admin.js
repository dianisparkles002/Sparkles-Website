const express = require('express');
const multer = require('multer');
const config = require('../config');
const { db, getSettings, setSettings, setSettingsBulk } = require('../db');
const {
  verifyAdminPassword,
  createAdminSessionCookie,
  clearAdminSessionCookie,
  isAdminAuthenticated,
  requireAdmin,
  loginLimiter
} = require('../middleware/security');
const {
  normalizeGoogleDriveImageUrl
} = require('../services/images');
const {
  getMenuGrouped,
  hydrateMenuItem,
  getEventsSplit,
  buildWhatsAppUrl,
  buildTelHref
} = require('../services/data');
const { importCatalogFile, importCatalogText } = require('../services/menuCatalog');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.MAX_UPLOAD_BYTES,
    files: 20
  }
});

function withFlash(url, msg, type = 'ok') {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}flash=${encodeURIComponent(msg)}&ftype=${type}`;
}

function adminLocals(req, activeTab, pageTitle) {
  return {
    activeTab,
    pageTitle,
    flash: req.query.flash || '',
    flashType: req.query.ftype === 'err' ? 'err' : 'ok',
    settings: getSettings(),
    csrfToken: req.res.locals.csrfToken
  };
}

// Login / Logout
router.get('/login', (req, res) => {
  if (isAdminAuthenticated(req)) {
    return res.redirect('/admin');
  }
  return res.render('admin/login', {
    error: req.query.err || '',
    csrfToken: res.locals.csrfToken
  });
});

router.post('/login', loginLimiter, (req, res) => {
  const password = String(req.body.password || '');
  if (!verifyAdminPassword(password)) {
    return res.status(401).render('admin/login', {
      error: 'Incorrect password. Please try again.',
      csrfToken: res.locals.csrfToken
    });
  }
  createAdminSessionCookie(res);
  return res.redirect('/admin');
});

router.post('/logout', (req, res) => {
  clearAdminSessionCookie(res);
  res.redirect('/admin/login');
});

// Protect all routes below
router.use(requireAdmin);

// Dashboard
router.get('/', (req, res) => {
  const counts = {
    menuItems: db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c,
    soldOutItems: db.prepare('SELECT COUNT(*) AS c FROM menu_items WHERE available = 0').get().c,
    upcomingEvents: getEventsSplit({ includeHidden: false }).upcoming.length,
    pictures: db.prepare('SELECT COUNT(*) AS c FROM pictures').get().c,
    rooms: db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c,
    newEnquiries: db.prepare("SELECT COUNT(*) AS c FROM enquiries WHERE status = 'new'").get().c
  };
  res.render('admin/dashboard', {
    ...adminLocals(req, 'dashboard', 'Admin Dashboard'),
    counts
  });
});

/* =========================================================
 * MENU MANAGEMENT (Categories, Items, Quick Edit, Duplicate, Bulk Photos)
 * ======================================================= */
router.get('/menu', (req, res) => {
  const menuGrouped = getMenuGrouped();
  const categories = db.prepare('SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/menu', {
    ...adminLocals(req, 'menu', 'Menu Management'),
    menuGrouped,
    categories
  });
});

router.post('/menu/categories', (req, res) => {
  const nameEn = String(req.body.name_en || '').trim();
  const nameSw = String(req.body.name_sw || '').trim();
  if (!nameEn) {
    return res.redirect(withFlash('/admin/menu', 'Category name in English is required.', 'err'));
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM menu_categories').get().m;
  db.prepare('INSERT INTO menu_categories (name_en, name_sw, sort_order) VALUES (?, ?, ?)').run(nameEn, nameSw, maxOrder + 1);
  return res.redirect(withFlash('/admin/menu', 'Category added.'));
});

router.post('/menu/categories/:id/rename', (req, res) => {
  const id = Number(req.params.id);
  const nameEn = String(req.body.name_en || '').trim();
  const nameSw = String(req.body.name_sw || '').trim();
  if (!nameEn) {
    return res.redirect(withFlash('/admin/menu', 'Category name in English is required.', 'err'));
  }
  db.prepare('UPDATE menu_categories SET name_en = ?, name_sw = ? WHERE id = ?').run(nameEn, nameSw, id);
  return res.redirect(withFlash('/admin/menu', 'Category updated.'));
});

router.post('/menu/categories/reorder', express.json(), (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  const stmt = db.prepare('UPDATE menu_categories SET sort_order = ? WHERE id = ?');
  ids.forEach((id, idx) => stmt.run(idx + 1, Number(id)));
  res.json({ ok: true });
});

router.post('/menu/categories/:id/delete', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM menu_categories WHERE id = ?').run(id);
  res.redirect(withFlash('/admin/menu', 'Category deleted.'));
});

router.get('/menu/items/new', (req, res) => {
  const categories = db.prepare('SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/menu-form', {
    ...adminLocals(req, 'menu', 'Add Menu Item'),
    categories,
    item: null
  });
});

router.get('/menu/items/:id/edit', (req, res) => {
  const id = Number(req.params.id);
  const raw = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id);
  if (!raw) return res.redirect(withFlash('/admin/menu', 'Menu item not found.', 'err'));
  const categories = db.prepare('SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/menu-form', {
    ...adminLocals(req, 'menu', 'Edit Menu Item'),
    categories,
    item: hydrateMenuItem(raw)
  });
});

function parseItemFormBody(body) {
  const optEn = [].concat(body['opt_label_en[]'] || body.opt_label_en || []);
  const optSw = [].concat(body['opt_label_sw[]'] || body.opt_label_sw || []);
  const optPrice = [].concat(body['opt_price_kes[]'] || body.opt_price_kes || []);
  const options = [];
  for (let i = 0; i < optEn.length; i++) {
    const labelEn = String(optEn[i] || '').trim();
    const labelSw = String(optSw[i] || '').trim();
    const price = Math.max(0, parseInt(optPrice[i], 10) || 0);
    if (labelEn || labelSw) {
      options.push({ label_en: labelEn || labelSw, label_sw: labelSw, price_kes: price });
    }
  }

  const tags = [].concat(body['tags[]'] || body.tags || []).filter(Boolean);
  const badge = ['none', 'chefs_special', 'new', 'popular'].includes(body.badge) ? body.badge : 'none';

  return {
    category_id: Number(body.category_id),
    name_en: String(body.name_en || '').trim(),
    name_sw: String(body.name_sw || '').trim(),
    short_desc_en: String(body.short_desc_en || '').trim(),
    short_desc_sw: String(body.short_desc_sw || '').trim(),
    details_en: String(body.details_en || '').trim(),
    details_sw: String(body.details_sw || '').trim(),
    price_kes: Math.max(0, parseInt(body.price_kes, 10) || 0),
    options_json: JSON.stringify(options),
    portion: String(body.portion || '').trim(),
    tags_json: JSON.stringify(tags),
    badge,
    available: body.available === '1' || body.available === 'on' ? 1 : 0,
    featured_home: body.featured_home === '1' || body.featured_home === 'on' ? 1 : 0
  };
}

router.post('/menu/items/save', (req, res) => {
  try {
    const id = req.body.id ? Number(req.body.id) : null;
    const data = parseItemFormBody(req.body);
    if (!data.name_en || !data.category_id) {
      return res.redirect(withFlash('/admin/menu', 'Item name (English) and category are required.', 'err'));
    }

    let imageUrl = '';
    let thumbUrl = '';
    const existing = id ? db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) : null;
    if (existing) {
      imageUrl = existing.image_url;
      thumbUrl = existing.thumb_url;
    }

    if (req.body.remove_photo === '1' && existing) {
      imageUrl = '';
      thumbUrl = '';
    } else if (String(req.body.photo_url || '').trim()) {
      imageUrl = resolveAdminImageUrl(req.body.photo_url);
      thumbUrl = imageUrl;
    }

    if (existing) {
      db.prepare(`
        UPDATE menu_items SET
          category_id = ?, name_en = ?, name_sw = ?,
          short_desc_en = ?, short_desc_sw = ?, details_en = ?, details_sw = ?,
          price_kes = ?, options_json = ?, portion = ?, tags_json = ?, badge = ?,
          available = ?, featured_home = ?, image_url = ?, thumb_url = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        data.category_id, data.name_en, data.name_sw,
        data.short_desc_en, data.short_desc_sw, data.details_en, data.details_sw,
        data.price_kes, data.options_json, data.portion, data.tags_json, data.badge,
        data.available, data.featured_home, imageUrl, thumbUrl, id
      );
      return res.redirect(withFlash('/admin/menu', 'Menu item updated.'));
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM menu_items WHERE category_id = ?').get(data.category_id).m;
    db.prepare(`
      INSERT INTO menu_items (
        category_id, name_en, name_sw, short_desc_en, short_desc_sw,
        details_en, details_sw, price_kes, options_json, portion,
        tags_json, badge, available, featured_home, image_url, thumb_url, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.category_id, data.name_en, data.name_sw, data.short_desc_en, data.short_desc_sw,
      data.details_en, data.details_sw, data.price_kes, data.options_json, data.portion,
      data.tags_json, data.badge, data.available, data.featured_home, imageUrl, thumbUrl, maxOrder + 1
    );
    return res.redirect(withFlash('/admin/menu', 'Menu item added.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/menu', err.message || 'Could not save menu item.', 'err'));
  }
});

router.post('/menu/items/:id/quick', express.json(), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  if (typeof req.body.available !== 'undefined') {
    const av = Number(req.body.available) ? 1 : 0;
    db.prepare("UPDATE menu_items SET available = ?, updated_at = datetime('now') WHERE id = ?").run(av, id);
  }
  if (typeof req.body.price_kes !== 'undefined') {
    const price = Math.max(0, parseInt(req.body.price_kes, 10) || 0);
    db.prepare("UPDATE menu_items SET price_kes = ?, updated_at = datetime('now') WHERE id = ?").run(price, id);
  }
  return res.json({ ok: true });
});

router.post('/menu/items/:id/duplicate', (req, res) => {
  const id = Number(req.params.id);
  const src = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id);
  if (!src) return res.redirect(withFlash('/admin/menu', 'Item not found.', 'err'));
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM menu_items WHERE category_id = ?').get(src.category_id).m;
  const newId = db.prepare(`
    INSERT INTO menu_items (
      category_id, name_en, name_sw, short_desc_en, short_desc_sw,
      details_en, details_sw, price_kes, options_json, portion,
      tags_json, badge, available, featured_home, image_url, thumb_url, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', '', ?)
  `).run(
    src.category_id, `${src.name_en} (Copy)`, src.name_sw ? `${src.name_sw} (Nakala)` : '',
    src.short_desc_en, src.short_desc_sw, src.details_en, src.details_sw,
    src.price_kes, src.options_json, src.portion, src.tags_json, src.badge,
    src.available, maxOrder + 1
  ).lastInsertRowid;
  return res.redirect(withFlash(`/admin/menu/items/${newId}/edit`, 'Item duplicated — update name and photo below.'));
});

router.post('/menu/items/reorder', express.json(), (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  const stmt = db.prepare('UPDATE menu_items SET sort_order = ? WHERE id = ?');
  ids.forEach((id, idx) => stmt.run(idx + 1, Number(id)));
  res.json({ ok: true });
});

router.post('/menu/items/:id/delete', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  res.redirect(withFlash('/admin/menu', 'Menu item deleted.'));
});

// Bulk image upload & matching for menu items
router.get('/menu/bulk-photos', (req, res) => {
  const items = db.prepare('SELECT id, name_en, thumb_url, image_url FROM menu_items ORDER BY category_id ASC, sort_order ASC').all();
  res.render('admin/menu-bulk-photos', {
    ...adminLocals(req, 'menu', 'Bulk Menu Photos'),
    items,
    uploadedPhotos: []
  });
});

router.post('/menu/bulk-photos/upload', (req, res) => {
  try {
    const urlLines = String(req.body.image_urls || '').split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
    if (!urlLines.length) return res.redirect(withFlash('/admin/menu/bulk-photos', 'Please enter at least one Google Drive image URL.', 'err'));

    const uploadedPhotos = urlLines.map((url, index) => {
      const imageUrl = resolveAdminImageUrl(url);
      return { originalName: `Google Drive image ${index + 1}`, imageUrl, thumbUrl: imageUrl };
    });

    const items = db.prepare('SELECT id, name_en, thumb_url, image_url FROM menu_items ORDER BY category_id ASC, sort_order ASC').all();
    return res.render('admin/menu-bulk-photos', {
      ...adminLocals(req, 'menu', 'Bulk Menu Photos'),
      items,
      uploadedPhotos,
      flash: `${uploadedPhotos.length} Google Drive photo(s) ready to match.`
    });
  } catch (err) {
    return res.redirect(withFlash('/admin/menu/bulk-photos', err.message || 'Could not add image URLs.', 'err'));
  }
});

router.post('/menu/bulk-photos/assign', (req, res) => {
  const imgUrls = [].concat(req.body['image_url[]'] || req.body.image_url || []);
  const thumbUrls = [].concat(req.body['thumb_url[]'] || req.body.thumb_url || []);
  const itemIds = [].concat(req.body['item_id[]'] || req.body.item_id || []);
  let updated = 0;

  for (let i = 0; i < imgUrls.length; i++) {
    const itemId = Number(itemIds[i]);
    const imageUrl = String(imgUrls[i] || '');
    const thumbUrl = String(thumbUrls[i] || imageUrl);
    if (itemId && imageUrl) {
      db.prepare("UPDATE menu_items SET image_url = ?, thumb_url = ?, updated_at = datetime('now') WHERE id = ?")
        .run(imageUrl, thumbUrl, itemId);
      updated += 1;
    }
  }
  return res.redirect(withFlash('/admin/menu', `Matched ${updated} photo(s) to menu items.`));
});

/* =========================================================
 * EVENTS MANAGEMENT
 * ======================================================= */
router.get('/events', (req, res) => {
  const { upcoming, past } = getEventsSplit({ includeHidden: true });
  res.render('admin/events', {
    ...adminLocals(req, 'events', 'Events'),
    upcoming,
    past
  });
});

router.get('/events/new', (req, res) => {
  res.render('admin/event-form', {
    ...adminLocals(req, 'events', 'Add Event'),
    event: null
  });
});

router.get('/events/:id/edit', (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(req.params.id));
  if (!event) return res.redirect(withFlash('/admin/events', 'Event not found.', 'err'));
  res.render('admin/event-form', {
    ...adminLocals(req, 'events', 'Edit Event'),
    event
  });
});

router.post('/events/save', (req, res) => {
  try {
    const id = req.body.id ? Number(req.body.id) : null;
    const titleEn = String(req.body.title_en || '').trim();
    const titleSw = String(req.body.title_sw || '').trim();
    const eventDate = String(req.body.event_date || '').trim();
    const startTime = String(req.body.start_time || '').trim();
    const endTime = String(req.body.end_time || '').trim();
    const descEn = String(req.body.description_en || '').trim();
    const descSw = String(req.body.description_sw || '').trim();
    const published = req.body.published === '1' || req.body.published === 'on' ? 1 : 0;

    if (!titleEn || !eventDate) {
      return res.redirect(withFlash('/admin/events', 'Event title (English) and date are required.', 'err'));
    }

    const existing = id ? db.prepare('SELECT * FROM events WHERE id = ?').get(id) : null;
    let posterUrl = existing ? existing.poster_url : '';
    let posterThumbUrl = existing ? existing.poster_thumb_url : '';

    if (req.body.remove_poster === '1' && existing) {
      posterUrl = '';
      posterThumbUrl = '';
    } else if (String(req.body.poster_url || '').trim()) {
      posterUrl = resolveAdminImageUrl(req.body.poster_url);
      posterThumbUrl = posterUrl;
    }

    if (existing) {
      db.prepare(`
        UPDATE events SET
          title_en = ?, title_sw = ?, event_date = ?, start_time = ?, end_time = ?,
          description_en = ?, description_sw = ?, poster_url = ?, poster_thumb_url = ?,
          published = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(titleEn, titleSw, eventDate, startTime, endTime, descEn, descSw, posterUrl, posterThumbUrl, published, id);
      return res.redirect(withFlash('/admin/events', 'Event updated.'));
    }

    db.prepare(`
      INSERT INTO events (title_en, title_sw, event_date, start_time, end_time, description_en, description_sw, poster_url, poster_thumb_url, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(titleEn, titleSw, eventDate, startTime, endTime, descEn, descSw, posterUrl, posterThumbUrl, published);
    return res.redirect(withFlash('/admin/events', 'Event added and live on the website.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/events', err.message || 'Could not save event.', 'err'));
  }
});

router.post('/events/:id/duplicate', (req, res) => {
  const src = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(req.params.id));
  if (!src) return res.redirect(withFlash('/admin/events', 'Event not found.', 'err'));
  // Default duplicate date to +7 days for weekly recurring nights
  const baseDate = new Date(`${src.event_date}T12:00:00Z`);
  const nextDate = Number.isNaN(baseDate.getTime())
    ? src.event_date
    : new Date(baseDate.getTime() + 7 * 86400000).toISOString().slice(0, 10);

  const newId = db.prepare(`
    INSERT INTO events (title_en, title_sw, event_date, start_time, end_time, description_en, description_sw, poster_url, poster_thumb_url, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    src.title_en, src.title_sw, nextDate, src.start_time, src.end_time,
    src.description_en, src.description_sw, src.poster_url, src.poster_thumb_url, 1
  ).lastInsertRowid;

  return res.redirect(withFlash(`/admin/events/${newId}/edit`, 'Event duplicated (+7 days). Adjust the date or details below.'));
});

router.post('/events/:id/delete', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM events WHERE id = ?').run(id);
  res.redirect(withFlash('/admin/events', 'Event deleted.'));
});

/* =========================================================
 * PICTURES & LOGO MANAGEMENT
 * ======================================================= */
router.get('/pictures', (req, res) => {
  const pictures = db.prepare('SELECT * FROM pictures ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/pictures', {
    ...adminLocals(req, 'pictures', 'Pictures & Logo'),
    pictures
  });
});

router.post('/pictures/upload', (req, res) => {
  try {
    const urlLines = String(req.body.image_urls || '').split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
    if (!urlLines.length) {
      if (req.headers['x-requested-with'] === 'XMLHttpRequest') return res.status(400).send('Please enter at least one Google Drive image URL.');
      return res.redirect(withFlash('/admin/pictures', 'Please enter at least one Google Drive image URL.', 'err'));
    }

    const category = ['food', 'drinks', 'rooftop', 'rooms', 'events', 'car_wash'].includes(req.body.category)
      ? req.body.category
      : 'food';
    const captionEn = String(req.body.caption_en || '').trim();
    const captionSw = String(req.body.caption_sw || '').trim();
    const altText = String(req.body.alt_text || '').trim();
    let maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM pictures').get().m;

    const stmt = db.prepare(`
      INSERT INTO pictures (category, caption_en, caption_sw, alt_text, image_url, thumb_url, mobile_url, visible, is_hero, sort_order)
      VALUES (?, ?, ?, ?, ?, '', '', 1, 0, ?)
    `);

    for (const url of urlLines) {
      const imageUrl = resolveAdminImageUrl(url);
      maxOrder += 1;
      stmt.run(category, captionEn, captionSw, altText || captionEn, imageUrl, maxOrder);
    }

    const redirectUrl = withFlash('/admin/pictures', `${urlLines.length} Google Drive picture(s) added.`);
    if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.json({ redirect: redirectUrl });
    }
    return res.redirect(redirectUrl);
  } catch (err) {
    if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(400).send(err.message || 'Could not add image URLs.');
    }
    return res.redirect(withFlash('/admin/pictures', err.message || 'Could not add image URLs.', 'err'));
  }
});

router.post('/pictures/:id/update', (req, res) => {
  const id = Number(req.params.id);
  const category = ['food', 'drinks', 'rooftop', 'rooms', 'events', 'car_wash'].includes(req.body.category)
    ? req.body.category
    : 'food';
  const captionEn = String(req.body.caption_en || '').trim();
  const captionSw = String(req.body.caption_sw || '').trim();
  const altText = String(req.body.alt_text || '').trim();
  const visible = req.body.visible === '1' || req.body.visible === 'on' ? 1 : 0;

  db.prepare(`
    UPDATE pictures SET category = ?, caption_en = ?, caption_sw = ?, alt_text = ?, visible = ?
    WHERE id = ?
  `).run(category, captionEn, captionSw, altText, visible, id);

  res.redirect(withFlash('/admin/pictures', 'Picture details updated.'));
});

router.post('/pictures/:id/replace', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM pictures WHERE id = ?').get(id);
    if (!existing) return res.redirect(withFlash('/admin/pictures', 'Picture not found.', 'err'));
    const imageUrl = resolveAdminImageUrl(req.body.image_url);
    if (!imageUrl) return res.redirect(withFlash('/admin/pictures', 'Please enter a Google Drive replacement URL.', 'err'));

    db.prepare('UPDATE pictures SET image_url = ?, thumb_url = ?, mobile_url = ? WHERE id = ?')
      .run(imageUrl, '', '', id);

    return res.redirect(withFlash('/admin/pictures', 'Image URL replaced.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/pictures', err.message || 'Could not replace image URL.', 'err'));
  }
});

router.post('/pictures/:id/hero', (req, res) => {
  const id = Number(req.params.id);
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE pictures SET is_hero = 0').run();
    db.prepare('UPDATE pictures SET is_hero = 1, visible = 1 WHERE id = ?').run(id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.redirect(withFlash('/admin/pictures', 'Hero image updated.'));
});

router.post('/pictures/reorder', express.json(), (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  const stmt = db.prepare('UPDATE pictures SET sort_order = ? WHERE id = ?');
  ids.forEach((id, idx) => stmt.run(idx + 1, Number(id)));
  res.json({ ok: true });
});

router.post('/pictures/:id/delete', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pictures WHERE id = ?').get(id);
  if (existing) {
    db.prepare('DELETE FROM pictures WHERE id = ?').run(id);
  }
  res.redirect(withFlash('/admin/pictures', 'Picture deleted.'));
});

router.post('/logo/upload', (req, res) => {
  try {
    const logoUrl = resolveAdminImageUrl(req.body.logo_url);
    if (!logoUrl) return res.redirect(withFlash('/admin/pictures', 'Please enter a Google Drive logo URL.', 'err'));
    setSettingsBulk({ logo_url: logoUrl, favicon_32_url: '', favicon_192_url: '' });
    return res.redirect(withFlash('/admin/pictures', 'Logo URL updated.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/pictures', err.message || 'Could not set logo.', 'err'));
  }
});

/* =========================================================
 * ROOMS MANAGEMENT
 * ======================================================= */
router.get('/rooms', (req, res) => {
  const rooms = db.prepare('SELECT * FROM rooms ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/rooms', {
    ...adminLocals(req, 'rooms', 'Rooms'),
    rooms
  });
});

router.post('/rooms/save', (req, res) => {
  try {
    const id = req.body.id ? Number(req.body.id) : null;
    const nameEn = String(req.body.name_en || '').trim();
    const nameSw = String(req.body.name_sw || '').trim();
    const descEn = String(req.body.description_en || '').trim();
    const descSw = String(req.body.description_sw || '').trim();
    const price = Math.max(0, parseInt(req.body.price_from_kes, 10) || 0);
    const visible = req.body.visible === '1' || req.body.visible === 'on' ? 1 : 0;

    if (!nameEn) return res.redirect(withFlash('/admin/rooms', 'Room name (English) is required.', 'err'));

    const existing = id ? db.prepare('SELECT * FROM rooms WHERE id = ?').get(id) : null;
    let imageUrl = existing ? existing.image_url : '';
    let thumbUrl = existing ? existing.thumb_url : '';

    if (req.body.remove_photo === '1' && existing) {
      imageUrl = '';
      thumbUrl = '';
    } else if (String(req.body.photo_url || '').trim()) {
      imageUrl = resolveAdminImageUrl(req.body.photo_url);
      thumbUrl = imageUrl;
    }

    if (existing) {
      db.prepare(`
        UPDATE rooms SET name_en = ?, name_sw = ?, description_en = ?, description_sw = ?,
          price_from_kes = ?, image_url = ?, thumb_url = ?, visible = ?
        WHERE id = ?
      `).run(nameEn, nameSw, descEn, descSw, price, imageUrl, thumbUrl, visible, id);
      return res.redirect(withFlash('/admin/rooms', 'Room updated.'));
    }

    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM rooms').get().m;
    db.prepare(`
      INSERT INTO rooms (name_en, name_sw, description_en, description_sw, price_from_kes, image_url, thumb_url, visible, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(nameEn, nameSw, descEn, descSw, price, imageUrl, thumbUrl, visible, maxOrder + 1);
    return res.redirect(withFlash('/admin/rooms', 'Room added.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/rooms', err.message || 'Could not save room.', 'err'));
  }
});

router.post('/rooms/:id/delete', (req, res) => {
  db.prepare('DELETE FROM rooms WHERE id = ?').run(Number(req.params.id));
  res.redirect(withFlash('/admin/rooms', 'Room deleted.'));
});

/* =========================================================
 * CAR WASH MANAGEMENT
 * ======================================================= */
router.get('/car-wash', (req, res) => {
  const services = db.prepare('SELECT * FROM car_wash_services ORDER BY sort_order ASC, id ASC').all();
  res.render('admin/car-wash', {
    ...adminLocals(req, 'car-wash', 'Car Wash Services'),
    services
  });
});

router.post('/car-wash/save', (req, res) => {
  const id = req.body.id ? Number(req.body.id) : null;
  const nameEn = String(req.body.name_en || '').trim();
  const nameSw = String(req.body.name_sw || '').trim();
  const descEn = String(req.body.description_en || '').trim();
  const descSw = String(req.body.description_sw || '').trim();
  const price = Math.max(0, parseInt(req.body.price_kes, 10) || 0);
  const visible = req.body.visible === '1' || req.body.visible === 'on' ? 1 : 0;

  if (!nameEn) return res.redirect(withFlash('/admin/car-wash', 'Service name (English) is required.', 'err'));

  if (id) {
    db.prepare(`
      UPDATE car_wash_services SET name_en = ?, name_sw = ?, description_en = ?, description_sw = ?, price_kes = ?, visible = ?
      WHERE id = ?
    `).run(nameEn, nameSw, descEn, descSw, price, visible, id);
    return res.redirect(withFlash('/admin/car-wash', 'Car wash service updated.'));
  }

  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM car_wash_services').get().m;
  db.prepare(`
    INSERT INTO car_wash_services (name_en, name_sw, description_en, description_sw, price_kes, visible, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(nameEn, nameSw, descEn, descSw, price, visible, maxOrder + 1);
  return res.redirect(withFlash('/admin/car-wash', 'Car wash service added.'));
});

router.post('/car-wash/:id/delete', (req, res) => {
  db.prepare('DELETE FROM car_wash_services WHERE id = ?').run(Number(req.params.id));
  res.redirect(withFlash('/admin/car-wash', 'Car wash service deleted.'));
});

/* =========================================================
 * ENQUIRIES & RESERVATIONS
 * ======================================================= */
router.get('/enquiries', (req, res) => {
  const filterType = ['table', 'room'].includes(req.query.type) ? req.query.type : 'all';
  const filterStatus = ['new', 'contacted', 'done'].includes(req.query.status) ? req.query.status : 'all';

  let sql = 'SELECT * FROM enquiries WHERE 1=1';
  const params = [];
  if (filterType !== 'all') {
    sql += ' AND type = ?';
    params.push(filterType);
  }
  if (filterStatus !== 'all') {
    sql += ' AND status = ?';
    params.push(filterStatus);
  }
  sql += ' ORDER BY created_at DESC, id DESC';

  const enquiries = db.prepare(sql).all(...params);
  res.render('admin/enquiries', {
    ...adminLocals(req, 'enquiries', 'Enquiries & Reservations'),
    enquiries,
    filterType,
    filterStatus,
    buildWhatsAppUrl,
    buildTelHref
  });
});

router.post('/enquiries/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = ['new', 'contacted', 'done'].includes(req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, id);
  res.redirect(withFlash('/admin/enquiries', 'Enquiry status updated.'));
});

router.post('/enquiries/:id/delete', (req, res) => {
  db.prepare('DELETE FROM enquiries WHERE id = ?').run(Number(req.params.id));
  res.redirect(withFlash('/admin/enquiries', 'Enquiry deleted.'));
});

/* =========================================================
 * SITE SETTINGS
 * ======================================================= */
router.get('/settings', (req, res) => {
  res.render('admin/settings', adminLocals(req, 'settings', 'Site Settings'));
});

router.post('/settings', (req, res) => {
  const allowedKeys = [
    'site_name', 'phone', 'whatsapp', 'email',
    'address_en', 'address_sw', 'maps_url',
    'hours_en', 'hours_sw',
    'hero_heading_en', 'hero_heading_sw',
    'tagline_en', 'tagline_sw',
    'rooftop_intro_en', 'rooftop_intro_sw',
    'facebook_url', 'instagram_url', 'tiktok_url',
    'notification_email', 'analytics_id', 'analytics_snippet', 'base_url'
  ];
  const updates = {};
  for (const k of allowedKeys) {
    updates[k] = String(req.body[k] ?? '').trim();
  }
  setSettingsBulk(updates);
  res.redirect(withFlash('/admin/settings', 'Site settings saved.'));
});

/* =========================================================
 * MENU CATALOG MANAGEMENT
 * ======================================================= */
router.post('/menu/catalog/restore', (req, res) => {
  try {
    const result = importCatalogFile();
    return res.redirect(withFlash('/admin/menu', `Menu restored: ${result.items} items across ${result.categories} categories.`));
  } catch (err) {
    return res.redirect(withFlash('/admin/menu', err.message || 'Could not restore menu.', 'err'));
  }
});

router.post('/menu/catalog/upload', upload.single('catalog'), (req, res) => {
  try {
    if (!req.file) return res.redirect(withFlash('/admin/menu', 'Please choose a CSV catalog file.', 'err'));
    const result = importCatalogText(req.file.buffer.toString('utf8'));
    return res.redirect(withFlash('/admin/menu', `Catalog imported: ${result.items} items across ${result.categories} categories.`));
  } catch (err) {
    return res.redirect(withFlash('/admin/menu', err.message || 'Could not import catalog.', 'err'));
  }
});

// Add a one-click direct hero image upload route.
router.post('/pictures/hero/upload', (req, res) => {
  try {
    const heroUrl = resolveAdminImageUrl(req.body.hero_url);
    if (!heroUrl) return res.redirect(withFlash('/admin/pictures', 'Please enter a Google Drive hero image URL.', 'err'));

    db.exec('BEGIN');
    try {
      db.prepare('UPDATE pictures SET is_hero = 0').run();
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM pictures').get().m;
      db.prepare(`
        INSERT INTO pictures (category, caption_en, caption_sw, alt_text, image_url, thumb_url, mobile_url, visible, is_hero, sort_order)
        VALUES ('rooftop', 'Diani Sparkles', '', 'Diani Sparkles hero image', ?, '', '', 1, 1, ?)
      `).run(heroUrl, maxOrder + 1);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return res.redirect(withFlash('/admin/pictures', 'Google Drive hero background activated.'));
  } catch (err) {
    return res.redirect(withFlash('/admin/pictures', err.message || 'Could not set hero image.', 'err'));
  }
});

function resolveAdminImageUrl(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  return normalizeGoogleDriveImageUrl(value);
}

module.exports = router;

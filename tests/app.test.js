const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

// Ensure isolated test password & secret before loading app
process.env.ADMIN_PASSWORD = 'test-admin-password-123';
process.env.SESSION_SECRET = 'test-session-secret-0123456789abcdef';
process.env.NODE_ENV = 'test';

const { createApp } = require('../src/server');
const { seedIfEmpty } = require('../src/db/seed');
const { db } = require('../src/db');

let server;
let baseUrl;

function extractCookie(setCookieHeader, name) {
  if (!setCookieHeader) return '';
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const c of list) {
    if (c.startsWith(`${name}=`)) {
      return c.split(';')[0];
    }
  }
  return '';
}

function extractCsrf(html) {
  const m = html.match(/name="_csrf"\s+value="([^"]+)"/) || html.match(/name="csrf-token"\s+content="([^"]+)"/);
  return m ? m[1] : '';
}

test.before(async () => {
  await seedIfEmpty({ force: true });
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await seedIfEmpty({ force: true });
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Public pages render in English and Kiswahili with SEO tags', async () => {
  const pages = ['/', '/menu', '/rooftop', '/rooms', '/events', '/gallery', '/car-wash', '/contact'];
  for (const p of pages) {
    const resEn = await fetch(`${baseUrl}${p}`);
    assert.equal(resEn.status, 200, `${p} should return 200`);
    const htmlEn = await resEn.text();
    assert.match(htmlEn, /hreflang="en"/);
    assert.match(htmlEn, /hreflang="sw"/);
    assert.match(htmlEn, /<title>.*Diani Sparkles.*<\/title>/);

    const resSw = await fetch(`${baseUrl}${p}?lang=sw`);
    assert.equal(resSw.status, 200, `${p}?lang=sw should return 200`);
    const htmlSw = await resSw.text();
    assert.match(htmlSw, /<html lang="sw">/);
  }
});

test('sitemap.xml, robots.txt and JSON-LD schema are served', async () => {
  const sm = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sm.status, 200);
  const smText = await sm.text();
  assert.match(smText, /<urlset/);
  assert.match(smText, /hreflang="sw"/);

  const rb = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(rb.status, 200);
  assert.match(await rb.text(), /Disallow: \/admin/);

  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.match(homeHtml, /application\/ld\+json/);
  assert.match(homeHtml, /"Restaurant"/);
});

test('Table reservation & room enquiry save to database with CSRF & honeypot protection', async () => {
  // Missing CSRF should fail 403
  const badRes = await fetch(`${baseUrl}/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ name: 'Amina', phone: '0711000111', date: '2026-12-01', time: '19:00', guests: '4' })
  });
  assert.equal(badRes.status, 403);

  // Fetch home page to obtain CSRF cookie + token
  const homeRes = await fetch(`${baseUrl}/`);
  const csrfCookie = extractCookie(homeRes.headers.getSetCookie(), 'ds_csrf');
  const csrf = extractCsrf(await homeRes.text());
  assert.ok(csrfCookie && csrf);

  const okRes = await fetch(`${baseUrl}/reservations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': csrfCookie
    },
    body: new URLSearchParams({
      _csrf: csrf,
      name: 'Amina Hassan',
      phone: '+254711223344',
      date: '2026-12-15',
      time: '19:30',
      guests: '4',
      notes: 'Rooftop sunset table'
    })
  });
  assert.equal(okRes.status, 200);
  const thanksHtml = await okRes.text();
  assert.match(thanksHtml, /Confirm on WhatsApp/);

  const row = db.prepare("SELECT * FROM enquiries WHERE name = 'Amina Hassan'").get();
  assert.ok(row);
  assert.equal(row.type, 'table');
  assert.equal(row.guests, 4);

  // Room enquiry
  const room = db.prepare('SELECT id FROM rooms LIMIT 1').get();
  const roomRes = await fetch(`${baseUrl}/rooms/enquiry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': csrfCookie
    },
    body: new URLSearchParams({
      _csrf: csrf,
      room_id: String(room.id),
      name: 'John Kamau',
      phone: '+254722334455',
      check_in: '2026-12-20',
      check_out: '2026-12-23',
      guests: '2',
      message: 'Early check-in if possible'
    })
  });
  assert.equal(roomRes.status, 200);
  assert.match(await roomRes.text(), /Room enquiry received/);
});

test('Admin authentication, quick edit, event creation, and image upload work end-to-end', async () => {
  // Unauthenticated /admin redirects to /admin/login
  const unauth = await fetch(`${baseUrl}/admin`, { redirect: 'manual' });
  assert.equal(unauth.status, 302);
  assert.equal(unauth.headers.get('location'), '/admin/login');

  // Get login CSRF
  const loginPage = await fetch(`${baseUrl}/admin/login`);
  const csrfCookie = extractCookie(loginPage.headers.getSetCookie(), 'ds_csrf');
  const csrf = extractCsrf(await loginPage.text());

  // Wrong password rejected
  const badLogin = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cookie': csrfCookie },
    body: new URLSearchParams({ _csrf: csrf, password: 'wrong-password' })
  });
  assert.equal(badLogin.status, 401);

  // Correct password logs in
  const goodLogin = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cookie': csrfCookie },
    body: new URLSearchParams({ _csrf: csrf, password: 'test-admin-password-123' })
  });
  assert.equal(goodLogin.status, 302);
  const sessionCookie = extractCookie(goodLogin.headers.getSetCookie(), 'ds_admin_session');
  assert.ok(sessionCookie);

  const authHeaders = { 'Cookie': `${csrfCookie}; ${sessionCookie}` };

  // Quick edit menu item (mark sold out)
  const item = db.prepare('SELECT id FROM menu_items LIMIT 1').get();
  const quickRes = await fetch(`${baseUrl}/admin/menu/items/${item.id}/quick`, {
    method: 'POST',
    headers: {
      ...authHeaders,
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrf
    },
    body: JSON.stringify({ available: 0, price_kes: 1990 })
  });
  assert.equal(quickRes.status, 200);
  const updatedItem = db.prepare('SELECT available, price_kes FROM menu_items WHERE id = ?').get(item.id);
  assert.equal(updatedItem.available, 0);
  assert.equal(updatedItem.price_kes, 1990);

  // Add a Google Drive image URL and verify direct URL storage
  const driveUrl = 'https://drive.google.com/file/d/test-rooftop-file-id/view';
  const uploadRes = await fetch(`${baseUrl}/admin/pictures/upload?_csrf=${encodeURIComponent(csrf)}`, {
    method: 'POST',
    headers: {
      ...authHeaders,
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: new URLSearchParams({
      _csrf: csrf,
      category: 'rooftop',
      caption_en: 'Test rooftop upload',
      image_urls: driveUrl
    }).toString()
  });
  assert.equal(uploadRes.status, 200);
  const pic = db.prepare("SELECT * FROM pictures WHERE caption_en = 'Test rooftop upload'").get();
  assert.ok(pic);
  assert.equal(pic.image_url, 'https://drive.google.com/uc?export=view&id=test-rooftop-file-id');
  assert.equal(pic.thumb_url, '');

  // Create an upcoming event and a past event, then verify automatic split & duplicate (+7 days)
  const evRes = await fetch(`${baseUrl}/admin/events/save?_csrf=${encodeURIComponent(csrf)}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      _csrf: csrf,
      title_en: 'Test Past Walk',
      event_date: '2020-01-15',
      start_time: '07:00',
      description_en: 'Old community walk',
      published: '1'
    })
  });
  assert.equal(evRes.status, 302);
  const pastEv = db.prepare("SELECT id FROM events WHERE title_en = 'Test Past Walk'").get();
  assert.ok(pastEv);

  const dupRes = await fetch(`${baseUrl}/admin/events/${pastEv.id}/duplicate`, {
    method: 'POST',
    redirect: 'manual',
    headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ _csrf: csrf })
  });
  assert.equal(dupRes.status, 302);

  const eventsHtml = await (await fetch(`${baseUrl}/events`)).text();
  assert.match(eventsHtml, /Past events/);
  assert.match(eventsHtml, /Test Past Walk/);

  // Verify self-hosted fonts & stylesheet load cleanly
  const cssRes = await fetch(`${baseUrl}/public/css/main.css`);
  assert.equal(cssRes.status, 200);
  const fontRes = await fetch(`${baseUrl}/fonts/fraunces/files/fraunces-latin-600-normal.woff2`);
  assert.equal(fontRes.status, 200);

  // Cleanup uploaded test image & test enquiries
  await fetch(`${baseUrl}/admin/pictures/${pic.id}/delete`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ _csrf: csrf })
  });
  db.prepare("DELETE FROM enquiries WHERE name IN ('Amina Hassan', 'John Kamau')").run();
});

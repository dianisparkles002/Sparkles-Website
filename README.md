# Diani Sparkles — Website & Admin Panel

Mobile-first, bilingual (English & Kiswahili) website and phone-friendly admin panel for **Diani Sparkles** — bar, restaurant, rooftop bar, accommodation, events, and on-site car wash on Diani Beach, Kwale County, Kenya.

## Tech Stack
- **Runtime**: Node.js (`>=22.5.0`, using built-in `node:sqlite`)
- **Server & Templates**: Express + EJS + `compression` + `helmet`
- **Database**: SQLite (`data/diani_sparkles.sqlite` in WAL mode)
- **Images**: `multer` + `sharp` (automatic resize and WebP conversion for main images, mobile hero variants, and card thumbnails)
- **Fonts**: Self-hosted `@fontsource/fraunces` and `@fontsource/plus-jakarta-sans` (fast loading on mobile data)
- **Optional Email**: `nodemailer` for new reservation / room enquiry notifications

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`**:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set:
   - `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH` — see below)
   - `SESSION_SECRET` (a random string at least 32 characters long)
   - `BASE_URL` (e.g. `http://localhost:3000` locally, or `https://yourdomain.co.ke` in production)

   **Generating a strong `SESSION_SECRET`**:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   **Optional (recommended): Generating a hashed `ADMIN_PASSWORD_HASH`**:
   ```bash
   node -e "const c=require('crypto'),s=c.randomBytes(16).toString('hex');console.log(s+':'+c.scryptSync('your-strong-password',s,64).toString('hex'))"
   ```
   If `ADMIN_PASSWORD_HASH` is set in `.env`, you can remove `ADMIN_PASSWORD`.

3. **Start the website**:
   ```bash
   npm start
   ```
   On first run, the database is automatically created and populated with clearly marked `[Sample]` menu items, rooms, events, gallery gradient placeholders, and car wash services.

   - Public website: `http://localhost:3000`
   - Kiswahili version: `http://localhost:3000/?lang=sw`
   - Admin panel: `http://localhost:3000/admin`

4. **Run automated tests**:
   ```bash
   npm test
   ```

## Deployment (Affordable Hosting)

This project runs as a single lightweight Node.js process with local file storage (`data/` and `uploads/`), making it ideal for:
- **A small Linux VPS** (DigitalOcean, Hetzner, Linode, etc. with Node 22+, PM2, and Caddy/Nginx for automatic HTTPS)
- **Railway / Render / Fly.io** with a persistent volume mounted at `/app/data` and `/app/uploads`

### Example VPS setup (Ubuntu + PM2 + Caddy)
1. Install Node.js 22+ and `pm2`:
   ```bash
   npm install -g pm2
   ```
2. Upload project files, run `npm install --omit=dev`, create `.env` with `NODE_ENV=production`, `BASE_URL=https://your-domain.com`, `ADMIN_PASSWORD_HASH`, and `SESSION_SECRET`.
3. Start with PM2:
   ```bash
   pm2 start src/server.js --name diani-sparkles
   pm2 save
   ```
4. Proxy port `3000` through Caddy or Nginx with HTTPS enabled. (HTTPS is required for secure cookies in production.)

## Backing Up the Database & Uploads

Everything dynamic lives in two folders:
- `data/diani_sparkles.sqlite` (all menu items, events, rooms, car wash services, enquiries, settings)
- `uploads/` (all uploaded photos, thumbnails, and logo/favicon files)

To create a safe backup at any time (even while the site is running):
```bash
# Safe SQLite online backup using Node
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/diani_sparkles.sqlite');db.exec(\"VACUUM INTO 'backup-\"+new Date().toISOString().slice(0,10)+\".sqlite'\");"
# Plus archive uploads/
tar -czf uploads-backup-$(date +%F).tar.gz uploads/
```

## Placeholder Items to Replace Before Launch

All seeded items are prefixed with `[Sample]` / `[Mfano]` so you can find and replace them in `/admin`:
- **Site Settings** (`/admin/settings`): Phone number, WhatsApp number (`2547XXXXXXXXX`), email, street address, Google Maps link, opening hours, social links (Facebook, Instagram, TikTok), optional notification email, analytics ID, and base URL once your domain is chosen.
- **Logo** (`/admin/pictures`): Currently displays the "Diani Sparkles" text wordmark until your logo is uploaded.
- **Photos** (`/admin/pictures`, `/admin/menu`, `/admin/rooms`, `/admin/events`): Currently using generated ocean-navy & gold gradient placeholders; replace with your real photos and choose the best rooftop/beach shot with **"Set as hero image"**.
- **Menu, Rooms, Events & Car Wash**: Update prices in KES, descriptions, and Kiswahili translations in `/admin`.

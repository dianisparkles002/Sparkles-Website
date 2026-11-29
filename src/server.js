require('dotenv/config');
const path = require('node:path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const config = require('./config');
const { seedIfEmpty } = require('./db/seed');
const { csrfMiddleware } = require('./middleware/security');
const { router: publicRouter, buildPageLocals } = require('./routes/public');
const adminRouter = require('./routes/admin');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  }));
  app.use(compression());
  app.use(cookieParser());
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(express.json({ limit: '1mb' }));

  // Static assets & self-hosted fonts
  app.use('/public', express.static(path.join(config.ROOT_DIR, 'public'), { maxAge: '7d' }));
  app.use('/uploads', express.static(config.UPLOADS_DIR, { maxAge: '30d' }));
  app.use('/fonts/fraunces', express.static(path.join(config.ROOT_DIR, 'node_modules/@fontsource/fraunces'), { maxAge: '30d' }));
  app.use('/fonts/plus-jakarta-sans', express.static(path.join(config.ROOT_DIR, 'node_modules/@fontsource/plus-jakarta-sans'), { maxAge: '30d' }));

  // CSRF protection on all state-changing requests
  app.use(csrfMiddleware);

  // Routes
  app.use('/admin', adminRouter);
  app.use('/', publicRouter);

  // 404 handler
  app.use((req, res) => {
    const locals = buildPageLocals(req, '', 'homeTitle', 'homeDesc');
    res.status(404).render('public/404', {
      ...locals,
      pageTitle: '404 | Diani Sparkles'
    });
  });

  // Error handler (including upload size errors)
  app.use((err, req, res, _next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).send('Image file is too large. Maximum size is 12 MB per image.');
    }
    console.error('[ERROR]', err);
    return res.status(500).send('Something went wrong. Please try again.');
  });

  return app;
}

async function startServer() {
  await seedIfEmpty();
  if (!config.ADMIN_PASSWORD && !config.ADMIN_PASSWORD_HASH) {
    console.warn('[SECURITY WARNING] Neither ADMIN_PASSWORD nor ADMIN_PASSWORD_HASH is set in .env. Admin login is disabled until configured.');
  }
  const app = createApp();
  return app.listen(config.PORT, () => {
    console.log(`Diani Sparkles running at http://localhost:${config.PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };

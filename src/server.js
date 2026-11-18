/**
 * BotLens - crawler detection & logging prototype.
 *
 * Request flow:
 *   botDetection   -> classifies the User-Agent, sets req.bot (analytics only)
 *   requestLogger  -> on response finish: optional rDNS check, then insert into SQLite
 *   routes         -> /landing (same HTML for everyone), /admin/bots (dashboard)
 */
require('dotenv').config();

const path = require('node:path');
const express = require('express');

const botDetection = require('./middleware/botDetection');
const requestLogger = require('./middleware/requestLogger');
const adminAuth = require('./middleware/adminAuth');
const landingRouter = require('./routes/landing');
const adminRouter = require('./routes/admin');

const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const isTrue = (v) => /^(1|true|yes)$/i.test(v || '');

const app = express();
app.disable('x-powered-by');

// Behind a proxy (Heroku, Render, nginx, a CDN...) the real client IP is in
// X-Forwarded-For. Only enable this when you actually are behind one, otherwise
// clients could spoof their IP.
if (isTrue(process.env.TRUST_PROXY)) app.set('trust proxy', true);

// 1. Classify every request.
app.use(botDetection({ exposeHeader: isTrue(process.env.EXPOSE_BOT_HEADER) }));

// 2. Log every request except the dashboard itself. Static files ARE logged on
//    purpose: it shows e.g. facebookexternalhit fetching the og:image.
app.use(
  requestLogger({
    verifyBots: isTrue(process.env.VERIFY_BOTS),
    skip: (req) => req.path.startsWith('/admin'),
  })
);

// 3. Routes.
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h' }));
app.get('/', (req, res) => res.redirect(302, '/landing'));
app.use(landingRouter({ baseUrl: BASE_URL }));
app.use('/admin/bots', adminAuth(process.env.ADMIN_PASSWORD), adminRouter());

app.use((req, res) => res.status(404).type('text').send('Not found'));

app.listen(PORT, () => {
  console.log(`BotLens listening on http://localhost:${PORT}`);
  console.log(`  Landing page: http://localhost:${PORT}/landing`);
  console.log(`  Dashboard:    http://localhost:${PORT}/admin/bots`);
  if (!process.env.ADMIN_PASSWORD) console.warn('  ! ADMIN_PASSWORD not set - dashboard is disabled. Copy .env.example to .env.');
});

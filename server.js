// Tiny zero-dependency server for one site owned by one person.
//
// Each visitor type is served its own file: views/browser.html, views/google.html,
// views/facebook.html. build.js generates them from the live page slot, so content
// and button placement stay the same for everyone (no cloaking).
//
// Public routes:
//   /                 the live page (one of 3 slots, chosen in /admin)
//   POST /t           page view / button click beacon from public/track.js
//   anything else     static files from public/
//
// Owner routes (HTTP Basic Auth):
//   /admin            back office: overview & stats, pages, main button, Pixel & CAPI, guide
//   /admin/product    editor for the Halo Vision product page (data/content.json)
//   /admin/preview    ?n=1..3 or ?n=product, the saved page without tracking
//   /api/site         GET / PUT data/site.json (slots, main button, tracking)
//   /api/activate     POST {n}: make slot n live
//   /api/render       POST {slot}: preview HTML for unsaved editor changes
//   /api/starter      GET ?type=&lang=: starter content for a page type
//   /api/stats        GET: visit and click numbers
//   /api/upload       POST an image (raw body): returns its /uploads/ URL
//   /api/content      GET / PUT data/content.json (product page)

// Load settings (ADMIN_PASSWORD, ADMIN_USER, PORT) from .env if the file exists.
// Real environment variables win over .env, so a host's settings still apply.
try {
  process.loadEnvFile();
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const http = require('http');
const fs = require('fs'); // File System
const path = require('path');
const crypto = require('crypto');
const { detect, isBot } = require('./detect');
const content = require('./content');
const site = require('./site');
const stats = require('./stats');
const capi = require('./capi');
const templates = require('./templates');
const { buildPages, renderAny } = require('./build');

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const PUBLIC = path.join(__dirname, 'public');
const UPLOADS = path.join(PUBLIC, 'uploads');
const VIEWS = path.join(__dirname, 'views');

// Which file each visitor type gets.
const PAGES = {
  facebook: 'facebook.html',
  google: 'google.html',
  browser: 'browser.html',
};

const rebuild = () => buildPages(site.get(), content.get());

// Create the .html files from the current content when the server starts.
fs.mkdirSync(UPLOADS, { recursive: true });
rebuild();

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
const JSON_TYPE = 'application/json; charset=utf-8';
const HTML_TYPE = 'text/html; charset=utf-8';
const NO_STORE = { 'Cache-Control': 'no-store' };

function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(body);
}
const sendJson = (res, status, data, extra = {}) => send(res, status, JSON.stringify(data), JSON_TYPE, { ...NO_STORE, ...extra });

function serveStatic(res, pathname) {
  const file = path.join(PUBLIC, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(PUBLIC)) return send(res, 404, 'Not found');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
}

function clientIp(req) {
  // Behind a tunnel (cloudflared/ngrok) the real visitor IP is in a header.
  return req.headers['cf-connecting-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
}

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}

// --- Admin login: HTTP Basic Auth (the browser shows its own login box) ---
function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function isAdmin(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const [user, ...rest] = Buffer.from(header.slice(6), 'base64').toString().split(':');
  return safeEqual(user, ADMIN_USER) && safeEqual(rest.join(':'), ADMIN_PASSWORD);
}

// Returns true if the request may continue; otherwise it has already answered.
function requireAdmin(req, res) {
  if (!ADMIN_PASSWORD) {
    send(res, 503, 'Admin is turned off. Start the server with ADMIN_PASSWORD set, e.g.\n\n  ADMIN_PASSWORD=your-secret npm start\n');
    return false;
  }
  if (!isAdmin(req)) {
    send(res, 401, 'Login required', 'text/plain; charset=utf-8', { 'WWW-Authenticate': 'Basic realm="Admin", charset="UTF-8"' });
    return false;
  }
  return true;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Too large'));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req, limit = 1_000_000) {
  try {
    return JSON.parse((await readBody(req, limit)).toString('utf8'));
  } catch (err) {
    throw new Error(err.message === 'Too large' ? 'Too large' : 'Invalid JSON');
  }
}

// Owner API calls that change something must be JSON: a page on another site
// can't send that without the browser blocking it.
function isJson(req) {
  return (req.headers['content-type'] || '').startsWith('application/json');
}

// --- Image upload: raw bytes, checked by their first bytes, not by the name ---
const MAX_UPLOAD = 4 * 1024 * 1024;
function imageExt(buf) {
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 6).toString('ascii').match(/^GIF8[79]a$/)) return 'gif';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

async function handleUpload(req, res) {
  if (!(req.headers['content-type'] || '').startsWith('image/')) return sendJson(res, 415, { error: 'Send an image' });
  let buf;
  try {
    buf = await readBody(req, MAX_UPLOAD);
  } catch {
    return sendJson(res, 413, { error: 'Image is larger than 4 MB' });
  }
  const ext = imageExt(buf);
  if (!ext) return sendJson(res, 400, { error: 'Only PNG, JPG, WebP or GIF' });
  const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  sendJson(res, 200, { url: `/uploads/${name}` });
}

async function handleApi(req, res, url) {
  if (!requireAdmin(req, res)) return;
  const route = url.pathname;

  try {
    if (route === '/api/content') {
      if (req.method === 'GET') return sendJson(res, 200, content.get());
      if (req.method !== 'PUT') return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, PUT' });
      if (!isJson(req)) return sendJson(res, 415, { error: 'Send JSON' });
      const saved = content.save(await readJsonBody(req));
      rebuild();
      console.log(`${new Date().toISOString()}  admin     product content saved, pages rebuilt`);
      return sendJson(res, 200, saved);
    }

    if (route === '/api/site') {
      if (req.method === 'GET') return sendJson(res, 200, site.getPublic());
      if (req.method !== 'PUT') return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET, PUT' });
      if (!isJson(req)) return sendJson(res, 415, { error: 'Send JSON' });
      site.save(await readJsonBody(req, 2_000_000));
      rebuild();
      console.log(`${new Date().toISOString()}  admin     site saved, pages rebuilt`);
      return sendJson(res, 200, site.getPublic());
    }

    if (route === '/api/stats' && req.method === 'GET') return sendJson(res, 200, stats.summary());

    if (route === '/api/starter' && req.method === 'GET') {
      const data = templates.starter(url.searchParams.get('type'), url.searchParams.get('lang'));
      return data ? sendJson(res, 200, data) : sendJson(res, 404, { error: 'Unknown page type' });
    }

    if (req.method !== 'POST') return sendJson(res, 404, { error: 'Not found' });
    if (route === '/api/upload') return handleUpload(req, res);
    if (!isJson(req)) return sendJson(res, 415, { error: 'Send JSON' });

    if (route === '/api/activate') {
      const { n } = await readJsonBody(req);
      if (![1, 2, 3].includes(n)) return sendJson(res, 400, { error: 'n must be 1, 2 or 3' });
      site.activate(n);
      rebuild();
      console.log(`${new Date().toISOString()}  admin     page ${n} is now live`);
      return sendJson(res, 200, site.getPublic());
    }

    if (route === '/api/render') {
      const { slot } = await readJsonBody(req, 2_000_000);
      const clean = site.cleanSlot(slot, 0);
      return send(res, 200, renderAny(clean, site.get(), content.get(), { preview: true }), HTML_TYPE, NO_STORE);
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}

// --- Tracking beacon from public/track.js ---
const STANDARD_EVENTS = new Set(['PageView', ...site.EVENTS]);
const FROM_FACEBOOK = /(^|\.)(facebook|fb|instagram|messenger)\.com$/i;
const YEAR = 365 * 86400;

// Simple per-IP limit so one client can't flood the stats or the Conversions API.
const hits = new Map();
setInterval(() => hits.clear(), 60_000).unref();
const tooMany = (ip) => (hits.set(ip, (hits.get(ip) || 0) + 1).get(ip) > 120);

async function handleBeacon(req, res) {
  const ua = req.headers['user-agent'] || '';
  const ip = clientIp(req);
  let body;
  try {
    body = await readJsonBody(req, 4096);
  } catch {
    return send(res, 400, '');
  }
  const event = String(body.event || '');
  // Known crawlers were already counted as bots when they loaded the page.
  if (!STANDARD_EVENTS.has(event) || tooMany(ip) || isBot(ua)) return send(res, 204, '');

  const c = cookies(req);
  const setCookies = [];
  const secure = (req.headers['x-forwarded-proto'] || '').startsWith('https') ? '; Secure' : '';
  let vid = /^[a-f0-9]{32}$/.test(c.bl_v) ? c.bl_v : '';
  if (!vid) {
    vid = crypto.randomBytes(16).toString('hex');
    setCookies.push(`bl_v=${vid}; Max-Age=${YEAR}; Path=/; HttpOnly; SameSite=Lax${secure}`);
  }

  let pageUrl;
  try {
    pageUrl = new URL(String(body.url || ''));
  } catch {
    pageUrl = null;
  }

  if (event === 'PageView') {
    // One visit per 30 minutes: bl_s expires 30 minutes after the last page view.
    setCookies.push(`bl_s=1; Max-Age=1800; Path=/; HttpOnly; SameSite=Lax${secure}`);
    if (!c.bl_s) {
      let refHost = '';
      try { refHost = new URL(String(body.ref || '')).hostname; } catch {}
      stats.visit({ vid, fromFacebook: FROM_FACEBOOK.test(refHost) || Boolean(pageUrl?.searchParams.get('fbclid')) });
    }
  } else {
    stats.click(String(body.label || event).slice(0, 60));
  }

  send(res, 204, '', 'text/plain', setCookies.length ? { 'Set-Cookie': setCookies } : {});

  // Forward to the Conversions API after answering, so the visitor never waits on Meta.
  const fbclid = pageUrl?.searchParams.get('fbclid');
  capi.send({
    event,
    eventId: String(body.eventId || '').slice(0, 100),
    url: pageUrl ? pageUrl.href.slice(0, 1000) : site.get().siteUrl,
    ip,
    ua,
    fbp: c._fbp,
    fbc: c._fbc || (fbclid ? `fb.1.${Date.now()}.${fbclid}` : ''),
    label: event === 'PageView' ? '' : String(body.label || '').slice(0, 60),
  }).catch((err) => console.error('capi', err.message));
}

function sendFile(res, file, extra = {}) {
  fs.readFile(file, (err, html) => {
    if (err) return send(res, 500, 'Page missing');
    send(res, 200, html, HTML_TYPE, { ...NO_STORE, ...extra });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  if (url.pathname === '/t' && req.method === 'POST') return handleBeacon(req, res);

  if (url.pathname === '/admin' || url.pathname === '/admin/') {
    if (!requireAdmin(req, res)) return;
    return sendFile(res, path.join(VIEWS, 'dashboard.html'));
  }
  if (url.pathname === '/admin/product') {
    if (!requireAdmin(req, res)) return;
    return sendFile(res, path.join(VIEWS, 'admin.html'));
  }
  if (url.pathname === '/admin/preview') {
    if (!requireAdmin(req, res)) return;
    const n = url.searchParams.get('n');
    const s = site.get();
    const slot = n === 'product' ? { ...s.slots[0], type: 'product' } : s.slots[Number(n) - 1];
    if (!slot) return send(res, 404, 'Not found');
    return send(res, 200, renderAny(slot, s, content.get(), { preview: true }), HTML_TYPE, NO_STORE);
  }

  if (url.pathname !== '/') return serveStatic(res, url.pathname);

  // ?as=facebook|google|browser previews a visitor's page from a normal browser.
  const forced = url.searchParams.get('as');
  const visitor = PAGES[forced] ? forced : detect(req.headers['user-agent']);

  fs.readFile(path.join(VIEWS, PAGES[visitor]), 'utf8', (err, html) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, html, HTML_TYPE, {
      'Vary': 'User-Agent', // caches must store one copy per visitor type
      'X-Visitor-Type': visitor,
    });
  });

  // Crawlers never run track.js, so count them here (people are counted by the beacon).
  if (!forced && isBot(req.headers['user-agent'])) stats.bot();
  console.log(`${new Date().toISOString()}  ${visitor.padEnd(8)}  ${clientIp(req)}  ${req.headers['user-agent'] || '-'}`);
});

server.listen(PORT, () => {
  console.log(`Site:  http://localhost:${PORT}`);
  console.log(ADMIN_PASSWORD
    ? `Admin: http://localhost:${PORT}/admin  (user: ${ADMIN_USER})`
    : 'Admin: off. Set ADMIN_PASSWORD to turn it on.');
});

// Save pending stats before exiting.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stats.flush();
    process.exit(0);
  });
}

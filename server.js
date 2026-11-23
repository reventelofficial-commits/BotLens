// Tiny zero-dependency server.
//
// Each visitor type is served its own file: views/browser.html, views/google.html,
// views/facebook.html. build.js generates them from data/content.json using one
// shared layout (views/page.js), so content and button placement stay the same.
//
// Routes:
//   /             product page, routed per visitor type
//   /admin        back office for editing the content (password protected)
//   /api/content  GET / PUT the content as JSON (password protected)
//   anything else static files from public/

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
const { detect } = require('./detect');
const content = require('./content');
const { buildPages } = require('./build');

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const PUBLIC = path.join(__dirname, 'public');
const ADMIN_PAGE = path.join(__dirname, 'views', 'admin.html');

const VIEWS = path.join(__dirname, 'views');

// Which file each visitor type gets.
const PAGES = {
  facebook: 'facebook.html',
  google: 'google.html',
  browser: 'browser.html',
};

// Create the .html files from the current content when the server starts.
buildPages(content.get());

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, ...extra });
  res.end(body);
}

function serveStatic(res, pathname) {
  const file = path.join(PUBLIC, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(PUBLIC)) return send(res, 404, 'Not found');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  });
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

function readJsonBody(req, limit = 1_000_000) {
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
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApi(req, res) {
  if (!requireAdmin(req, res)) return;
  const json = 'application/json; charset=utf-8';
  const noStore = { 'Cache-Control': 'no-store' };

  if (req.method === 'GET') return send(res, 200, JSON.stringify(content.get()), json, noStore);

  if (req.method === 'PUT') {
    // Only accept JSON: a page on another site can't send this without the browser blocking it.
    if (!(req.headers['content-type'] || '').startsWith('application/json')) {
      return send(res, 415, JSON.stringify({ error: 'Send JSON' }), json);
    }
    try {
      const saved = content.save(await readJsonBody(req));
      buildPages(saved); // rewrite views/*.html with the new content
      console.log(`${new Date().toISOString()}  admin     content saved, pages rebuilt`);
      return send(res, 200, JSON.stringify(saved), json, noStore);
    } catch (err) {
      return send(res, 400, JSON.stringify({ error: err.message }), json);
    }
  }

  send(res, 405, JSON.stringify({ error: 'Method not allowed' }), json, { Allow: 'GET, PUT' });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/content') return handleApi(req, res);

  if (url.pathname === '/admin') {
    if (!requireAdmin(req, res)) return;
    return fs.readFile(ADMIN_PAGE, (err, html) => {
      if (err) return send(res, 500, 'Admin page missing');
      send(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-store' });
    });
  }

  if (url.pathname !== '/') return serveStatic(res, url.pathname);

  // ?as=facebook|google|browser previews a visitor's page from a normal browser.
  const forced = url.searchParams.get('as');
  const visitor = PAGES[forced] ? forced : detect(req.headers['user-agent']);

  fs.readFile(path.join(VIEWS, PAGES[visitor]), 'utf8', (err, html) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, html, 'text/html; charset=utf-8', {
      'Vary': 'User-Agent', // caches must store one copy per visitor type
      'X-Visitor-Type': visitor,
    });
  });

  // Behind a tunnel (cloudflared/ngrok) the real visitor IP is in a header.
  const ip = req.headers['cf-connecting-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  console.log(`${new Date().toISOString()}  ${visitor.padEnd(8)}  ${ip}  ${req.headers['user-agent'] || '-'}`);
});

server.listen(PORT, () => {
  console.log(`Site:  http://localhost:${PORT}`);
  console.log(ADMIN_PASSWORD
    ? `Admin: http://localhost:${PORT}/admin  (user: ${ADMIN_USER})`
    : 'Admin: off. Set ADMIN_PASSWORD to turn it on.');
});

/**
 * Minimal HTTP Basic Auth for the dashboard. Password comes from ADMIN_PASSWORD.
 * Username is ignored. Fails closed if no password is configured.
 *
 * Fine for a prototype; use real auth (SSO, sessions) before production.
 * Basic Auth sends the password on every request, so only use it over HTTPS.
 */
const crypto = require('node:crypto');

function adminAuth(password) {
  return function requireAdmin(req, res, next) {
    if (!password) {
      return res.status(503).type('text').send('Dashboard disabled: set ADMIN_PASSWORD in .env');
    }

    const header = req.get('authorization') || '';
    const [scheme, encoded] = header.split(' ');
    if (scheme === 'Basic' && encoded) {
      const decoded = Buffer.from(encoded, 'base64').toString('utf8');
      const supplied = decoded.slice(decoded.indexOf(':') + 1);
      if (safeEqual(supplied, password)) return next();
    }

    res.set('WWW-Authenticate', 'Basic realm="BotLens admin", charset="UTF-8"');
    res.status(401).type('text').send('Authentication required');
  };
}

/** Constant-time comparison (hash first so lengths always match). */
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

module.exports = adminAuth;

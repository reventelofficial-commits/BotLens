/**
 * Request logger middleware.
 *
 * Writes one row per request to SQLite AFTER the response has been sent
 * (`res.on('finish')`), so logging and DNS verification never slow down
 * or alter what the visitor receives - and we know the final status code.
 */
const { insertVisit } = require('../db');
const { verifyBotIp, normalizeIp } = require('../lib/verifyBot');

/**
 * @param {object} opts
 * @param {boolean} opts.verifyBots  run reverse-DNS checks for bots that declare verifyDomains
 * @param {(req) => boolean} [opts.skip]  return true to skip logging a request
 */
function requestLogger({ verifyBots = false, skip = () => false } = {}) {
  return function logRequest(req, res, next) {
    if (skip(req)) return next();

    // Capture request details now; req may be reused after finish.
    const queryIndex = req.originalUrl.indexOf('?');
    const entry = {
      ts: new Date().toISOString(),
      path: req.path,
      query: queryIndex >= 0 ? req.originalUrl.slice(queryIndex + 1) : null,
      bot_type: req.bot?.type || 'human',
      bot_name: req.bot?.name || null,
      user_agent: req.get('user-agent') || null,
      ip: normalizeIp(req.ip),
      referrer: req.get('referer') || null,
    };
    const verifyDomains = req.bot?.verifyDomains;

    res.on('finish', async () => {
      entry.status = res.statusCode;
      try {
        if (verifyBots && verifyDomains) {
          const { status, host } = await verifyBotIp(entry.ip, verifyDomains);
          entry.verification = status;
          entry.verified_host = host;
        }
        insertVisit(entry);
      } catch (err) {
        console.error('[botlens] failed to log visit:', err);
      }
    });

    next();
  };
}

module.exports = requestLogger;

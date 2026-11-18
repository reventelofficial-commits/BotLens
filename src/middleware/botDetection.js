/**
 * Bot detection middleware.
 *
 * Attaches `req.bot` = { type, name, label, isBot, verifyDomains } for logging.
 *
 * IMPORTANT: this is for analytics only. Route handlers must NOT branch on
 * `req.bot` to change page content. Serving crawlers different content than
 * users ("cloaking") violates Google and Facebook policies.
 */
const { classifyUserAgent } = require('../lib/classify');

function botDetection({ exposeHeader = false } = {}) {
  return function detectBot(req, res, next) {
    req.bot = classifyUserAgent(req.get('user-agent'));

    // Debug aid only: a response header, never a body change.
    if (exposeHeader) res.set('X-Bot-Classification', `${req.bot.type}; name=${req.bot.name}`);

    next();
  };
}

module.exports = botDetection;

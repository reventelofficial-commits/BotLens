/**
 * Pure User-Agent classifier. No I/O, so it is easy to unit-test (see test/).
 */
const { categories, signatures, genericBotPattern } = require('../../config/bot-signatures');

/**
 * @param {string|undefined} userAgent
 * @returns {{ type: string, name: string, label: string, isBot: boolean, verifyDomains: string[]|null }}
 */
function classifyUserAgent(userAgent) {
  const ua = (userAgent || '').trim();

  // An empty UA is almost never a real browser.
  if (!ua) return result('other_bot', '(empty user agent)');

  for (const sig of signatures) {
    if (sig.pattern.test(ua)) return result(sig.category, sig.name, sig.verifyDomains);
  }

  if (genericBotPattern.test(ua)) return result('other_bot', 'unknown bot');

  return result('human', 'browser');
}

function result(type, name, verifyDomains = null) {
  return {
    type,
    name,
    label: categories[type]?.label || type,
    isBot: type !== 'human',
    verifyDomains,
  };
}

module.exports = { classifyUserAgent, categories };

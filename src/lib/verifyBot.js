/**
 * Reverse-DNS verification ("is this really Googlebot?").
 *
 * Anyone can send `User-Agent: Googlebot`. Google's documented check is:
 *   1. Reverse lookup the request IP        -> crawl-66-249-66-1.googlebot.com
 *   2. Hostname must end in an allowed domain (googlebot.com, google.com, ...)
 *   3. Forward lookup that hostname          -> must resolve back to the same IP
 *
 * Results are cached per IP+domains so a busy crawler doesn't cause a DNS storm.
 */
const dns = require('node:dns').promises;

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const DNS_TIMEOUT_MS = 2000;
const cache = new Map();

/**
 * @param {string} ip
 * @param {string[]} allowedDomains
 * @returns {Promise<{ status: 'verified'|'fake'|'error', host: string|null }>}
 */
async function verifyBotIp(ip, allowedDomains) {
  const cleanIp = normalizeIp(ip);
  const key = `${cleanIp}|${allowedDomains.join(',')}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  const value = await doVerify(cleanIp, allowedDomains);
  // Don't cache transient errors; retry next time.
  if (value.status !== 'error') cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
  return value;
}

async function doVerify(ip, allowedDomains) {
  let hostnames;
  try {
    hostnames = await withTimeout(dns.reverse(ip), DNS_TIMEOUT_MS);
  } catch (err) {
    // No PTR record at all (e.g. 127.0.0.1, home ISP) => the UA claim is false.
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'EINVAL') {
      return { status: 'fake', host: null };
    }
    return { status: 'error', host: null };
  }

  for (const host of hostnames) {
    const allowed = allowedDomains.some((d) => host === d || host.endsWith(`.${d}`));
    if (!allowed) continue;
    try {
      const addrs = await withTimeout(dns.lookup(host, { all: true }), DNS_TIMEOUT_MS);
      if (addrs.some((a) => normalizeIp(a.address) === ip)) return { status: 'verified', host };
    } catch {
      return { status: 'error', host };
    }
  }
  return { status: 'fake', host: hostnames[0] || null };
}

/** "::ffff:66.249.66.1" -> "66.249.66.1" */
function normalizeIp(ip) {
  return (ip || '').replace(/^::ffff:/, '');
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error('DNS timeout'), { code: 'ETIMEOUT' })), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { verifyBotIp, normalizeIp };

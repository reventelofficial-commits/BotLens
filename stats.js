// Visit and click counts in data/stats.json, kept per day (Thai time, UTC+7).
//
// - A visit is counted once per 30 minutes per browser (the bl_s cookie, see server.js).
// - Visits are counted from the beacon that public/track.js sends, so only browsers that
//   run JavaScript and are not a known crawler are counted. Crawlers are counted apart as "bots".
// - Admin previews are never counted.
// - Unique visitors are counted from a random cookie ID, stored hashed, per day.
//
// Writes are batched: the file is saved at most every 5 seconds and on shutdown.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, 'data', 'stats.json');
const KEEP_DAYS = 400;
const MAX_LABELS = 200; // distinct button names per day

let data = { days: {} };
try {
  data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

// Date in Thai time, as YYYY-MM-DD.
function dayKey(date = new Date()) {
  return new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

function today() {
  const key = dayKey();
  data.days[key] ??= { visits: 0, fb: 0, bots: 0, clicks: {}, visitors: [] };
  return data.days[key];
}

const hash = (vid) => crypto.createHash('sha256').update(vid).digest('base64url').slice(0, 12);

let timer = null;
function flush() {
  clearTimeout(timer);
  timer = null;
  // Drop days older than KEEP_DAYS.
  const cutoff = dayKey(new Date(Date.now() - KEEP_DAYS * 86_400_000));
  for (const key of Object.keys(data.days)) if (key < cutoff) delete data.days[key];
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, FILE);
}
function changed() {
  timer ??= setTimeout(flush, 5000);
}

function visit({ vid, fromFacebook }) {
  const d = today();
  d.visits++;
  if (fromFacebook) d.fb++;
  const h = hash(vid);
  if (!d.visitors.includes(h)) d.visitors.push(h);
  changed();
}

function click(label) {
  const d = today();
  const key = String(label || '-').slice(0, 60);
  if (key in d.clicks || Object.keys(d.clicks).length < MAX_LABELS) d.clicks[key] = (d.clicks[key] || 0) + 1;
  changed();
}

function bot() {
  today().bots++;
  changed();
}

const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);

// Numbers for the admin overview.
function summary() {
  const now = Date.now();
  const keys = Array.from({ length: 30 }, (_, i) => dayKey(new Date(now - i * 86_400_000)));
  const day = (k) => data.days[k] || { visits: 0, fb: 0, bots: 0, clicks: {}, visitors: [] };
  const range = (n) => keys.slice(0, n).map(day);

  const all = Object.values(data.days);
  const allVisitors = new Set(all.flatMap((d) => d.visitors));
  const t = day(keys[0]);
  const totalVisits = all.reduce((a, d) => a + d.visits, 0);
  const totalClicks = all.reduce((a, d) => a + sum(d.clicks), 0);

  // Clicks per button over the last 30 days.
  const byButton = {};
  for (const d of range(30)) for (const [k, v] of Object.entries(d.clicks)) byButton[k] = (byButton[k] || 0) + v;

  return {
    today: { visits: t.visits, unique: t.visitors.length, clicks: sum(t.clicks), bots: t.bots },
    total: { visits: totalVisits, unique: allVisitors.size, fb: all.reduce((a, d) => a + d.fb, 0), clicks: totalClicks, bots: all.reduce((a, d) => a + d.bots, 0) },
    ctr: totalVisits ? totalClicks / totalVisits : 0,
    last7: { visits: range(7).reduce((a, d) => a + d.visits, 0), clicks: range(7).reduce((a, d) => a + sum(d.clicks), 0) },
    last30: { visits: range(30).reduce((a, d) => a + d.visits, 0), clicks: range(30).reduce((a, d) => a + sum(d.clicks), 0) },
    daily: keys.slice(0, 7).map((k) => ({ date: k, visits: day(k).visits, unique: day(k).visitors.length, clicks: sum(day(k).clicks), bots: day(k).bots })),
    byButton: Object.entries(byButton).sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count })),
  };
}

module.exports = { visit, click, bot, summary, flush };

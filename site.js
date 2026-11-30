// Page builder data: data/site.json.
// Holds the 3 page slots, which one is live, the shared main button and the
// Meta Pixel / Conversions API settings. Single owner, single URL: there are no
// accounts or slugs, the live slot is served at "/".
//
// Every save goes through clean(), which coerces input to the expected shape,
// drops unknown keys and restricts values that land in URLs, styles or scripts.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const templates = require('./templates');

const FILE = path.join(__dirname, 'data', 'site.json');
// The Conversions API access token lives apart from site.json, in a git-ignored file,
// so the page data can be committed without leaking it.
const SECRETS = path.join(__dirname, 'data', 'secrets.json');

const TYPES = ['sale', 'line', 'links', 'html', 'product'];
const EVENTS = ['Lead', 'Contact', 'CompleteRegistration', 'InitiateCheckout', 'AddToCart', 'Subscribe', 'ViewContent', 'Schedule', 'SubmitApplication'];
const SECTION_KINDS = ['logo', 'duo', 'hero', 'text', 'image', 'button', 'slider', 'grid', 'numbers', 'reviews', 'main'];
const THEME_COUNT = 12;

// --- Coercion helpers ---
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v, fn, max = 50) => (Array.isArray(v) ? v.slice(0, max).map(fn) : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const oneOf = (v, options, fallback = options[0]) => (options.includes(v) ? v : fallback);
const bool = (v, fallback = true) => (typeof v === 'boolean' ? v : fallback);
const id = (v) => (typeof v === 'string' && /^[a-z0-9]{4,16}$/i.test(v) ? v : crypto.randomBytes(4).toString('hex'));

// Colours go into style attributes: hex only, or empty for "use the theme colour".
const HEX = /^#[0-9a-f]{3,8}$/i;
const colour = (v) => (HEX.test(v) ? v : '');

// Links people can click: web, phone, e-mail and LINE. Anything else (javascript:, data:) is dropped.
const LINK = /^(https?:\/\/|tel:|mailto:|line:\/\/)/i;
const link = (v) => {
  const s = str(v, 1000).trim();
  return LINK.test(s) ? s : '';
};
// Images: our own uploads or a web URL.
const image = (v) => {
  const s = str(v, 1000).trim();
  return /^\/uploads\/[a-z0-9]+\.(png|jpe?g|webp|gif)$/i.test(s) || /^https?:\/\//i.test(s) ? s : '';
};
// Meta Pixel IDs go inside a <script>, so digits only.
const PIXEL_ID = /^\d{5,20}$/;

function cleanButton(b) {
  b = obj(b);
  return {
    id: id(b.id),
    show: bool(b.show),
    text: str(b.text, 100),
    url: link(b.url),
    label: str(b.label, 60), // name used in stats; falls back to the button text
    style: oneOf(b.style, ['solid', 'outline']),
    effect: oneOf(b.effect, ['none', 'pulse', 'bounce', 'shake']),
    color: colour(b.color),
    textColor: colour(b.textColor),
    event: oneOf(b.event, EVENTS),
  };
}

function cleanSection(s) {
  s = obj(s);
  const kind = oneOf(s.kind, SECTION_KINDS, 'text');
  const base = { id: id(s.id), kind, show: bool(s.show) };
  switch (kind) {
    case 'logo': return { ...base, image: image(s.image), size: oneOf(s.size, ['m', 's', 'l']) };
    case 'duo': return { ...base, layout: oneOf(s.layout, ['row', 'col']), a: cleanButton(s.a), b: cleanButton(s.b) };
    case 'hero': return { ...base, title: str(s.title, 300), status: str(s.status, 120) };
    case 'text': return { ...base, text: str(s.text, 5000), size: oneOf(s.size, ['p', 'h1', 'h2', 'small']), align: oneOf(s.align, ['center', 'left']) };
    case 'image': return { ...base, image: image(s.image), url: link(s.url), label: str(s.label, 60), event: oneOf(s.event, EVENTS) };
    case 'button': return { ...base, button: cleanButton(s.button) };
    case 'slider': return { ...base, images: list(s.images, image, 12).filter(Boolean) };
    case 'grid': return {
      ...base,
      mode: oneOf(s.mode, ['grid', 'carousel']),
      title: str(s.title, 200),
      desc: str(s.desc, 500),
      cols: oneOf(Number(s.cols), [2, 3]),
      event: oneOf(s.event, EVENTS),
      items: list(s.items, (i) => ({ image: image(obj(i).image), caption: str(obj(i).caption, 120), sub: str(obj(i).sub, 120), url: link(obj(i).url) }), 24),
    };
    case 'numbers': return { ...base, items: list(s.items, (i) => ({ value: str(obj(i).value, 20), label: str(obj(i).label, 60) }), 6) };
    case 'reviews': return {
      ...base,
      title: str(s.title, 200),
      showCount: oneOf(Number(s.showCount), [0, 1, 2, 3, 5]), // 0 = show all, otherwise a random N per visit
      items: list(s.items, (i) => ({ image: image(obj(i).image), name: str(obj(i).name, 60), stars: oneOf(Number(obj(i).stars), [5, 4, 3, 2, 1]), text: str(obj(i).text, 1000) }), 40),
    };
    default: return base; // 'main' uses the shared main button
  }
}

function cleanSlot(s, n) {
  s = obj(s);
  const sale = obj(s.sale), line = obj(s.line), links = obj(s.links), theme = obj(s.theme), meta = obj(s.meta);
  const lineBtn = (b) => ({ text: str(obj(b).text, 100), url: link(obj(b).url), event: oneOf(obj(b).event, EVENTS) });
  return {
    n,
    name: str(s.name, 60),
    type: oneOf(s.type, TYPES, 'sale'),
    sale: { sections: list(sale.sections, cleanSection, 40) },
    line: { logo: image(line.logo), heading: str(line.heading, 300), green: lineBtn(line.green), white: lineBtn(line.white) },
    links: {
      avatar: image(links.avatar),
      name: str(links.name, 100),
      bio: str(links.bio, 500),
      slides: list(links.slides, image, 12).filter(Boolean),
      buttons: list(links.buttons, cleanButton, 60),
      footer: str(links.footer, 300),
    },
    // Raw HTML written by the site owner. Only the owner (admin) can set it.
    html: { code: str(obj(s.html).code, 200_000) },
    theme: {
      id: Math.min(Math.max(parseInt(theme.id, 10) || 0, 0), THEME_COUNT - 1),
      bg: colour(theme.bg),
      text: colour(theme.text),
      bgImage: image(theme.bgImage),
    },
    meta: {
      lang: oneOf(meta.lang, ['th', 'en']),
      title: str(meta.title, 200),
      ogTitle: str(meta.ogTitle, 200),
      ogDesc: str(meta.ogDesc, 500),
      ogImage: image(meta.ogImage),
    },
  };
}

// prev: the saved data, so the CAPI token can be kept without the admin page ever seeing it.
function clean(input, prev = {}) {
  const c = obj(input);
  const t = obj(c.tracking);
  const prevT = obj(prev.tracking);

  const pixels = (Array.isArray(t.pixels) ? t.pixels : String(t.pixels || '').split(/\s+/))
    .map((p) => String(p).trim()).filter(Boolean).slice(0, 10);
  const bad = pixels.find((p) => !PIXEL_ID.test(p));
  if (bad) throw new Error(`Pixel ID must be digits only: ${bad.slice(0, 30)}`);

  // Token: "" keeps the saved one, null clears it, any other string replaces it.
  let capiToken = prevT.capiToken || '';
  if (t.capiToken === null) capiToken = '';
  else if (typeof t.capiToken === 'string' && t.capiToken.trim()) capiToken = t.capiToken.trim().slice(0, 500);

  const slotsIn = Array.isArray(c.slots) ? c.slots : [];
  const slots = [0, 1, 2].map((i) => cleanSlot(slotsIn[i], i + 1));
  const button = cleanButton(c.button);
  button.show = true;

  return {
    active: oneOf(Number(c.active), [1, 2, 3]),
    siteUrl: /^https?:\/\//i.test(str(c.siteUrl, 300)) ? str(c.siteUrl, 300).trim() : '',
    button,
    tracking: {
      pixels: [...new Set(pixels)],
      capiToken,
      capiTest: str(t.capiTest, 40).replace(/[^A-Za-z0-9_-]/g, ''),
      capiStatus: obj(prevT.capiStatus), // written by capi.js only
    },
    slots,
  };
}

// --- Load / save ---
let cache;
try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  saved.tracking = { ...saved.tracking, capiToken: readSecrets().capiToken || '' };
  cache = clean(saved, saved);
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
  // First run: carry over the Pixel ID already set for the Halo Vision page.
  const start = templates.initialSite('th');
  const oldPixel = require('./content').get().tracking?.metaPixelId;
  if (oldPixel) start.tracking.pixels = [oldPixel];
  cache = clean(start);
  write(cache);
}

function writeAtomic(file, text, mode) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text, mode ? { mode } : undefined);
  fs.renameSync(tmp, file);
}

function write(data) {
  const { capiToken, ...tracking } = data.tracking;
  writeAtomic(FILE, JSON.stringify({ ...data, tracking }, null, 2) + '\n');
  writeAtomic(SECRETS, JSON.stringify({ capiToken }) + '\n', 0o600);
}

function readSecrets() {
  try {
    return JSON.parse(fs.readFileSync(SECRETS, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    return {};
  }
}

function get() {
  return cache;
}

// What the admin page gets: the token itself never leaves the server.
function getPublic() {
  const { capiToken, ...tracking } = cache.tracking;
  return { ...cache, tracking: { ...tracking, capiTokenSet: Boolean(capiToken), capiToken: '' } };
}

function save(input) {
  const data = clean(input, cache);
  write(data);
  cache = data;
  return data;
}

function activate(n) {
  return save({ ...cache, active: n });
}

// Last Conversions API result. Kept in memory on every event; written to disk only when
// it flips between ok and failed, or once a minute, so busy pages don't rewrite the file.
let lastWrite = 0;
function setCapiStatus(status) {
  const flipped = cache.tracking.capiStatus.ok !== status.ok;
  cache = { ...cache, tracking: { ...cache.tracking, capiStatus: status } };
  if (flipped || Date.now() - lastWrite > 60_000) {
    lastWrite = Date.now();
    write(cache);
  }
}

module.exports = { get, getPublic, save, activate, setCapiStatus, cleanSlot, EVENTS, THEME_COUNT };

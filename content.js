// Loads, validates and saves the site content in data/content.json.
// Every page (browser, Google, Facebook) is built from this one file, so the
// Google page always shows the same content people see (no cloaking).

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data', 'content.json');

let cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));

function get() {
  return cache;
}

// Coerce untrusted input into the expected shape. Unknown keys are dropped.
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v, fn, max = 50) => (Array.isArray(v) ? v.slice(0, max).map(fn) : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const HEX = /^#[0-9a-f]{3,8}$/i;
// Meta Pixel IDs are digits only. Checked strictly because the ID goes inside a <script>.
const PIXEL_ID = /^\d{5,20}$/;

function cleanPixelId(v) {
  const id = str(v, 40).trim();
  if (id && !PIXEL_ID.test(id)) throw new Error('Meta Pixel ID must be digits only (e.g. 1126140270304659)');
  return id;
}

function clean(input) {
  const c = obj(input);
  const site = obj(c.site), hero = obj(c.hero), features = obj(c.features), demo = obj(c.demo);
  const specs = obj(c.specs), preorder = obj(c.preorder), faq = obj(c.faq), fb = obj(c.facebook);
  return {
    site: { name: str(site.name, 100), title: str(site.title, 200), description: str(site.description, 500), url: str(site.url, 500) },
    hero: { eyebrow: str(hero.eyebrow, 100), headline: str(hero.headline, 200), lead: str(hero.lead), cta: str(hero.cta, 100) },
    features: {
      heading: str(features.heading, 200),
      items: list(features.items, (i) => ({ icon: str(obj(i).icon, 4), title: str(obj(i).title, 100), text: str(obj(i).text) })),
    },
    demo: {
      heading: str(demo.heading, 200),
      intro: str(demo.intro),
      items: list(demo.items, (i) => ({ button: str(obj(i).button, 100), says: str(obj(i).says, 200), answer: str(obj(i).answer) })),
    },
    specs: {
      heading: str(specs.heading, 200),
      items: list(specs.items, (i) => ({ label: str(obj(i).label, 100), value: str(obj(i).value, 200) })),
    },
    preorder: {
      heading: str(preorder.heading, 200),
      price: str(preorder.price, 20),
      currency: str(preorder.currency, 3).toUpperCase(),
      button: str(preorder.button, 100),
      colours: list(preorder.colours, (i) => ({
        name: str(obj(i).name, 50),
        // Used inside a style attribute, so only plain hex colours are allowed.
        hex: HEX.test(obj(i).hex) ? obj(i).hex : '#1f2330',
      }), 12),
    },
    faq: {
      heading: str(faq.heading, 200),
      items: list(faq.items, (i) => ({ q: str(obj(i).q, 300), a: str(obj(i).a) })),
    },
    facebook: { title: str(fb.title, 200), description: str(fb.description, 500), image: str(fb.image, 500) },
    footer: { text: str(obj(c.footer).text, 300) },
    tracking: { metaPixelId: cleanPixelId(obj(c.tracking).metaPixelId) },
  };
}

function save(input) {
  const data = clean(input);
  // Write to a temp file first, then rename, so a crash never leaves a half-written file.
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, FILE);
  cache = data;
  return data;
}

module.exports = { get, save };

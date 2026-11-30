// Renders one page slot (sale page, LINE page, link hub or custom HTML) to a full HTML document.
// The product page type is rendered by views/page.js instead.
//
// Every visitor type gets the same document (no cloaking): `visitor` only sets data-visitor.
// Every interpolated value goes through esc(). Colours and image URLs are validated in site.js,
// and image URLs used in CSS are checked again with cssUrl().

const { esc } = require('./escape');
const THEMES = require('./themes');
const { pixelSnippet } = require('./tracking');

// Only plain URLs inside url('...'): no quotes, brackets, backslashes or spaces.
const cssUrl = (u) => (u && /^[^'"()\\\s<>]+$/.test(u) ? `url('${u}')` : '');
const HEX = /^#[0-9a-f]{3,8}$/i;

function button(b, extraClass = '') {
  if (!b || b.show === false || !b.text) return '';
  const style = [HEX.test(b.color) && `--b:${b.color}`, HEX.test(b.textColor) && `--bt:${b.textColor}`].filter(Boolean).join(';');
  const cls = ['btn', b.style === 'outline' && 'btn-outline', b.effect !== 'none' && b.effect && `fx-${b.effect}`, extraClass].filter(Boolean).join(' ');
  return `<a class="${cls}" href="${esc(b.url || '#')}" data-ev="${esc(b.event)}" data-label="${esc(b.label || b.text)}"${style ? ` style="${style}"` : ''}>${esc(b.text)}</a>`;
}

function img(src, alt = '', cls = '') {
  return src ? `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : '';
}

// Wraps content in a tracked link when there is a URL.
function linkWrap(url, event, label, inner, cls = '') {
  const c = cls ? ` class="${cls}"` : '';
  return url
    ? `<a${c} href="${esc(url)}" data-ev="${esc(event)}" data-label="${esc(label)}">${inner}</a>`
    : `<div${c}>${inner}</div>`;
}

function slides(images) {
  if (!images.length) return '';
  return `<div class="slides" data-slider>${images.map((src) => img(src)).join('')}</div>`;
}

const heading = (title) => (title ? `<h2 class="heading">${esc(title)}</h2>` : '');
const SIZE = { h1: 's-xl', h2: 's-lg', p: 's-md', small: 's-sm' };
const stars = (n) => `<span class="stars" aria-label="${n}/5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;

// Speech-bubble mark shown on the LINE page when no logo is uploaded (own drawing, not the LINE logo).
const BUBBLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#fff" d="M24 8C13.5 8 5 14.7 5 23c0 7.4 6.8 13.6 16 14.8.6.1 1.4.4 1.6.9.2.5.1 1.2.1 1.7l-.3 1.7c-.1.5-.4 1.9 1.6 1 2-.8 10.9-6.4 14.9-11C41.9 29 43 26.1 43 23 43 14.7 34.5 8 24 8z"/></svg>';

const SECTIONS = {
  logo: (s) => (s.image ? `<div class="logo logo-${s.size}">${img(s.image, 'logo')}</div>` : ''),
  duo: (s) => `<div class="pair ${s.layout}">${button(s.a)}${button(s.b)}</div>`,
  hero: (s) => `<header class="hero"><h1>${esc(s.title)}</h1>${s.status ? `<p class="status"><span class="dot"></span>${esc(s.status)}</p>` : ''}</header>`,
  text: (s) => `<p class="text ${SIZE[s.size]} a-${s.align}">${esc(s.text)}</p>`,
  image: (s) => (s.image ? linkWrap(s.url, s.event, s.label || 'image', img(s.image, s.label), 'image') : ''),
  button: (s) => button(s.button),
  slider: (s) => slides(s.images),
  grid: (s) => `${heading(s.title)}${s.desc ? `<p class="sub">${esc(s.desc)}</p>` : ''}
    <div class="${s.mode === 'carousel' ? 'carousel' : 'grid'}" style="--n:${s.cols}">
      ${s.items.map((i) => linkWrap(i.url, s.event, i.caption || 'grid', `${img(i.image, i.caption)}${esc(i.caption)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}`)).join('')}
    </div>`,
  numbers: (s) => `<div class="stats" style="--n:${Math.min(Math.max(s.items.length, 1), 3)}">${s.items.map((i) => `<div class="stat"><b>${esc(i.value)}</b><span>${esc(i.label)}</span></div>`).join('')}</div>`,
  reviews: (s) => `<section class="reviews" data-show="${s.showCount}">
      ${heading(s.title)}
      ${s.items.map((r) => `<figure class="card review">${img(r.image, r.name)}<div><strong>${esc(r.name)}</strong>${stars(r.stars)}<p>${esc(r.text)}</p></div></figure>`).join('')}
    </section>`,
};

function body(slot, site) {
  const main = button(site.button);
  switch (slot.type) {
    case 'line': {
      const l = slot.line;
      return `<main class="page page-line">
    ${l.logo ? img(l.logo, 'logo', 'line-logo') : `<div class="line-logo line-icon">${BUBBLE}</div>`}
    <h1>${esc(l.heading)}</h1>
    ${button({ ...l.green, label: 'line-open' }, 'btn-line')}
    ${button({ ...l.white, label: 'line-download' }, 'btn-white')}
  </main>`;
    }
    case 'links': {
      const l = slot.links;
      return `<main class="page page-links">
    ${img(l.avatar, l.name, 'avatar')}
    ${l.name ? `<h1 class="name">${esc(l.name)}</h1>` : ''}
    ${l.bio ? `<p class="bio">${esc(l.bio)}</p>` : ''}
    ${slides(l.slides)}
    ${l.buttons.map((b) => button(b)).join('\n    ')}
    ${l.footer ? `<p class="foot">${esc(l.footer)}</p>` : ''}
  </main>`;
    }
    case 'html':
      // Owner-written HTML, inserted as-is. {{button}} becomes the shared main button.
      return slot.html.code.split('{{button}}').join(main);
    default:
      return `<main class="page page-sale">
    ${slot.sale.sections.filter((s) => s.show).map((s) => (s.kind === 'main' ? main : SECTIONS[s.kind](s))).join('\n    ')}
  </main>`;
  }
}

// opts.preview: admin preview, so no Pixel and no stats beacons.
module.exports = function renderSlot(slot, site, { visitor = 'browser', preview = false } = {}) {
  const theme = THEMES[slot.theme.id] || THEMES[0];
  // Theme values are fixed constants from views/themes.js (some backgrounds are gradients);
  // the owner's own colours are hex only (checked in site.js and again here).
  const vars = [
    `--bg:${HEX.test(slot.theme.bg) ? slot.theme.bg : theme.bg}`,
    `--text:${HEX.test(slot.theme.text) ? slot.theme.text : theme.text}`,
    `--card:${theme.card}`,
    `--accent:${theme.accent}`,
    cssUrl(slot.theme.bgImage) && `--bg-image:${cssUrl(slot.theme.bgImage)}`,
].filter(Boolean).join(';');
  const m = slot.meta;
  const ogImage = m.ogImage && m.ogImage.startsWith('/') && site.siteUrl ? site.siteUrl.replace(/\/$/, '') + m.ogImage : m.ogImage;

  return `<!doctype html>
<html lang="${esc(m.lang)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(m.title || slot.name)}</title>
  <meta name="description" content="${esc(m.ogDesc)}">
  ${site.siteUrl ? `<link rel="canonical" href="${esc(site.siteUrl)}">` : ''}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(m.ogTitle || m.title)}">
  <meta property="og:description" content="${esc(m.ogDesc)}">
  ${site.siteUrl ? `<meta property="og:url" content="${esc(site.siteUrl)}">` : ''}
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">` : ''}
  <meta name="twitter:card" content="summary_large_image">
${preview ? '' : pixelSnippet(site.tracking.pixels)}
  <link rel="stylesheet" href="/builder.css">
</head>
<body class="type-${slot.type}${cssUrl(slot.theme.bgImage) ? ' has-bg-image' : ''}" data-visitor="${esc(visitor)}"${preview ? ' data-preview="1"' : ''} style="${vars}">
  ${body(slot, site)}
  <script src="/track.js"></script>
</body>
</html>
`;
};

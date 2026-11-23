// Shared page layout used by views/browser.js, views/google.js and views/facebook.js.
// Keeping one layout means all three show the same content and button placement
// (different content for Google or Meta's ad reviewer would be cloaking).
// - People see the design (CSS + JS).
// - Google reads the content, title, description and JSON-LD structured data.
// - Facebook reads the og: tags to build the share / ad preview card.
const { esc, jsonForScript, formatPrice } = require('./escape');

const GLASSES = `
  <defs>
    <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5eead4" stop-opacity=".55"/>
      <stop offset="1" stop-color="#8b5cf6" stop-opacity=".35"/>
    </linearGradient>
  </defs>
  <path class="frame" d="M8 52 L40 46 M392 52 L360 46" stroke-width="8" stroke-linecap="round" fill="none"/>
  <rect class="frame" x="36" y="36" width="140" height="96" rx="38" stroke-width="10" fill="url(#lens)"/>
  <rect class="frame" x="224" y="36" width="140" height="96" rx="38" stroke-width="10" fill="url(#lens)"/>
  <path class="frame" d="M176 66 Q200 48 224 66" stroke-width="9" fill="none"/>`;

// Meta Pixel snippet. The ID is set in /admin; content.js only allows digits,
// so it is safe to put inside the script. No ID = no pixel.
function metaPixel(id) {
  if (!/^\d+$/.test(id || '')) return '';
  return `  <!-- Meta Pixel Code -->
  <script>
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '${id}');
  fbq('track', 'PageView');
  </script>
  <noscript><img height="1" width="1" style="display:none"
  src="https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1"
  /></noscript>
  <!-- End Meta Pixel Code -->
`;
}

module.exports = function renderPage(c, visitor = 'browser') {
  const price = formatPrice(c.preorder.price, c.preorder.currency);
  const firstColour = c.preorder.colours[0];
  const firstDemo = c.demo.items[0];
  const fb = c.facebook;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: c.site.name,
    description: c.site.description,
    brand: { '@type': 'Brand', name: c.site.name },
    url: c.site.url,
    offers: {
      '@type': 'Offer',
      price: c.preorder.price,
      priceCurrency: c.preorder.currency || 'USD',
      availability: 'https://schema.org/PreOrder',
    },
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(c.site.title)}</title>

  <!-- Google -->
  <meta name="description" content="${esc(c.site.description)}">
  <link rel="canonical" href="${esc(c.site.url)}">
  <meta name="robots" content="index, follow">
  <script type="application/ld+json">
${jsonForScript(structuredData)}
  </script>

  <!-- Facebook (share and ad preview card) -->
  <meta property="og:type" content="product">
  <meta property="og:site_name" content="${esc(c.site.name)}">
  <meta property="og:title" content="${esc(fb.title)}">
  <meta property="og:description" content="${esc(fb.description)}">
  <meta property="og:url" content="${esc(c.site.url)}">
  <meta property="og:image" content="${esc(fb.image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">

${metaPixel(c.tracking && c.tracking.metaPixelId)}

  <link rel="stylesheet" href="/styles.css">
</head>
<body data-visitor="${esc(visitor)}"${firstColour ? ` style="--frame:${firstColour.hex}"` : ''}>
  <nav class="nav">
    <a href="#" class="logo">${esc(c.site.name)}</a>
    <div class="nav-links">
      <a href="#features">Features</a>
      <a href="#demo">Demo</a>
      <a href="#specs">Specs</a>
      <a href="#faq">FAQ</a>
    </div>
    <a href="#preorder" class="btn btn-small">Pre-order</a>
  </nav>

  <header class="hero">
    <div class="hero-text">
      <p class="eyebrow">${esc(c.hero.eyebrow)}</p>
      <h1>${esc(c.hero.headline)}</h1>
      <p class="lead">${esc(c.hero.lead)}</p>
      <div class="hero-cta">
        <a href="#preorder" class="btn">${esc(c.hero.cta)}</a>
        <a href="#demo" class="btn btn-ghost">Try the demo</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg class="glasses" viewBox="0 0 400 160">${GLASSES}
        <circle cx="352" cy="50" r="3.5" class="cam"/>
      </svg>
      ${firstDemo ? `<div class="hud"><span class="hud-dot"></span><span id="hud-line">${esc(firstDemo.answer.split('\n')[0])}</span></div>` : ''}
    </div>
  </header>

  <main>
    <section id="features" class="section">
      <h2>${esc(c.features.heading)}</h2>
      <div class="features">
        ${c.features.items.map((f) => `
        <article class="feature">
          <div class="icon">${esc(f.icon)}</div>
          <h3>${esc(f.title)}</h3>
          <p>${esc(f.text)}</p>
        </article>`).join('')}
      </div>
    </section>

    ${c.demo.items.length ? `
    <section id="demo" class="section demo">
      <div>
        <h2>${esc(c.demo.heading)}</h2>
        <p class="muted">${esc(c.demo.intro)}</p>
        <div class="scenarios">
          ${c.demo.items.map((d, i) => `
          <button class="scenario${i === 0 ? ' active' : ''}" data-says="${esc(d.says)}" data-answer="${esc(d.answer)}">${esc(d.button)}</button>`).join('')}
        </div>
      </div>
      <div class="lens-view">
        <div class="lens-label" id="lens-label">You say: “${esc(firstDemo.says)}”</div>
        <div class="lens-output" id="lens-output" aria-live="polite">${esc(firstDemo.answer)}</div>
      </div>
    </section>` : ''}

    <section id="specs" class="section">
      <h2>${esc(c.specs.heading)}</h2>
      <dl class="specs">
        ${c.specs.items.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('\n        ')}
      </dl>
    </section>

    <section id="preorder" class="section preorder">
      <div class="preorder-art" aria-hidden="true">
        <svg class="glasses small" viewBox="0 0 400 160">${GLASSES}</svg>
      </div>
      <div>
        <h2>${esc(c.preorder.heading)}</h2>
        <p class="price">${esc(price)}</p>
        ${firstColour ? `
        <p class="muted">Choose a frame colour: <strong id="colour-name">${esc(firstColour.name)}</strong></p>
        <div class="swatches">
          ${c.preorder.colours.map((col, i) => `
          <button class="swatch${i === 0 ? ' active' : ''}" style="--c:${col.hex}" data-name="${esc(col.name)}" aria-label="${esc(col.name)}"></button>`).join('')}
        </div>` : ''}
        <button class="btn" id="reserve">${esc(c.preorder.button)}</button>
        <p class="note" id="reserve-note" hidden>This is a mock-up. No order was placed.</p>
      </div>
    </section>

    <section id="faq" class="section">
      <h2>${esc(c.faq.heading)}</h2>
      ${c.faq.items.map((f) => `
      <details>
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`).join('')}
    </section>
  </main>

  <footer class="footer">
    <p>${esc(c.footer.text)}</p>
  </footer>

  <script src="/app.js"></script>
</body>
</html>
`;
};

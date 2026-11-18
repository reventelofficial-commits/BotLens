/**
 * Landing page template.
 *
 * Takes ONLY product data and the base URL - it never receives `req.bot`, which
 * makes it structurally impossible to serve different content to crawlers.
 */
const { esc, jsonForScript } = require('../lib/html');

function renderLanding({ product, baseUrl }) {
  const pageUrl = `${baseUrl}/landing`;
  const imageUrl = `${baseUrl}${product.image.path}`;

  // schema.org Product for Google rich results. `offers` is what makes it eligible.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: [imageUrl],
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brand },
    offers: {
      '@type': 'Offer',
      url: pageUrl,
      price: product.price,
      priceCurrency: product.currency,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(product.name)} - ${esc(product.tagline)}</title>
  <meta name="description" content="${esc(product.description)}">
  <link rel="canonical" href="${esc(pageUrl)}">

  <!-- Open Graph: read by facebookexternalhit for link previews -->
  <meta property="og:type" content="product">
  <meta property="og:site_name" content="${esc(product.brand)}">
  <meta property="og:title" content="${esc(product.name)} - ${esc(product.tagline)}">
  <meta property="og:description" content="${esc(product.description)}">
  <meta property="og:url" content="${esc(pageUrl)}">
  <meta property="og:image" content="${esc(imageUrl)}">
  <meta property="og:image:width" content="${product.image.width}">
  <meta property="og:image:height" content="${product.image.height}">
  <meta property="og:image:alt" content="${esc(product.image.alt)}">

  <!-- Twitter / X card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(product.name)} - ${esc(product.tagline)}">
  <meta name="twitter:description" content="${esc(product.description)}">
  <meta name="twitter:image" content="${esc(imageUrl)}">
  <meta name="twitter:image:alt" content="${esc(product.image.alt)}">

  <!-- Structured data for Google -->
  <script type="application/ld+json">${jsonForScript(jsonLd)}</script>

  <style>
    :root { --bg:#0f1222; --fg:#f4f5fb; --muted:#a9adc6; --accent:#ffb347; --card:#181c33; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--fg); line-height:1.55; }
    main { max-width: 1080px; margin: 0 auto; padding: 48px 20px; display:grid; gap:40px; grid-template-columns: 1.1fr 1fr; align-items:center; }
    @media (max-width: 820px) { main { grid-template-columns: 1fr; padding: 28px 16px; } }
    .eyebrow { color: var(--accent); font-weight: 600; letter-spacing: .08em; text-transform: uppercase; font-size: .8rem; }
    h1 { font-size: clamp(2rem, 5vw, 3.2rem); line-height: 1.1; margin: .3em 0 .4em; }
    p.lead { color: var(--muted); font-size: 1.1rem; max-width: 46ch; }
    ul { color: var(--muted); padding-left: 1.2em; }
    .price { font-size: 1.6rem; font-weight: 700; margin: 18px 0; }
    .cta { display:inline-block; background:var(--accent); color:#1b1300; font-weight:700; padding: 14px 28px; border-radius: 999px; text-decoration:none; }
    .cta:hover { filter: brightness(1.08); }
    img { width:100%; height:auto; border-radius: 18px; display:block; background: var(--card); }
  </style>
</head>
<body>
  <main>
    <section>
      <div class="eyebrow">${esc(product.brand)}</div>
      <h1>${esc(product.name)}</h1>
      <p class="lead">${esc(product.description)}</p>
      <ul>
        ${product.features.map((f) => `<li>${esc(f)}</li>`).join('\n        ')}
      </ul>
      <div class="price">${esc(product.currencySymbol)}${esc(product.price)}</div>
      <a class="cta" href="#order">${esc(product.cta)}</a>
    </section>
    <section>
      <img src="${esc(product.image.path)}" width="${product.image.width}" height="${product.image.height}" alt="${esc(product.image.alt)}">
    </section>
  </main>
</body>
</html>`;
}

module.exports = { renderLanding };

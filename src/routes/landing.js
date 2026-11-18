/**
 * Public landing page.
 *
 * Note what's NOT here: no `if (req.bot...)`. Every visitor gets byte-identical HTML.
 * Because the response doesn't depend on the User-Agent, we also don't send
 * `Vary: User-Agent`, so CDNs can cache one copy for everyone.
 */
const express = require('express');
const { renderLanding } = require('../views/landing');

const product = {
  brand: 'Lumen Labs',
  name: 'Aurora Desk Lamp',
  tagline: 'Light that follows the sun',
  description:
    'A smart desk lamp that shifts from cool daylight to warm amber through the day, so you focus in the morning and wind down at night.',
  features: [
    'Circadian colour temperature, 2700K to 6500K',
    'Touch dimmer with 10 brightness levels',
    'USB-C charging port in the base',
  ],
  price: '89.00',
  currency: 'USD',
  currencySymbol: '$',
  sku: 'AURORA-001',
  cta: 'Order now',
  // Facebook needs a raster image (PNG/JPG), ideally 1200x630, at an absolute URL.
  image: { path: '/images/product.png', width: 1200, height: 630, alt: 'Aurora Desk Lamp glowing on a desk' },
};

function landingRouter({ baseUrl }) {
  const router = express.Router();
  router.get('/landing', (req, res) => {
    res.type('html').send(renderLanding({ product, baseUrl }));
  });
  return router;
}

module.exports = landingRouter;

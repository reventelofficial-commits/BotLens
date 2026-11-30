// Builds the three page files for the live page slot:
//   views/browser.html   views/google.html   views/facebook.html
//
// The live slot is chosen in /admin (data/site.json "active"). A slot of type
// "product" renders the Halo Vision page from data/content.json (views/page.js);
// the other types are rendered by views/builder.js.
//
// Runs when the server starts and on every admin save. The .html files are
// generated, so hand edits are overwritten.

const fs = require('fs');
const path = require('path');
const renderPage = require('./views/page');
const renderSlot = require('./views/builder');

const VIEWS = path.join(__dirname, 'views');
const VISITORS = ['browser', 'google', 'facebook'];

// One slot to HTML. Also used for the admin preview (preview: true).
function renderAny(slot, site, content, opts = {}) {
  return slot.type === 'product'
    ? renderPage(content, opts.visitor, { pixels: site.tracking.pixels, preview: opts.preview })
    : renderSlot(slot, site, opts);
}

function buildPages(site, content) {
  const slot = site.slots[site.active - 1];
  for (const visitor of VISITORS) {
    const file = path.join(VIEWS, `${visitor}.html`);
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, renderAny(slot, site, content, { visitor }));
    fs.renameSync(tmp, file); // swap in the finished file so a visitor never gets half a page
  }
}

module.exports = { buildPages, renderAny };

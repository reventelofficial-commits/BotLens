// Builds the three page files from data/content.json:
//   views/browser.html   views/google.html   views/facebook.html
//
// Runs when the server starts and every time the admin saves.
// The .html files are generated, so edit content in /admin (or data/content.json),
// not in the .html files: hand edits are overwritten on the next save.

const fs = require('fs');
const path = require('path');
const renderPage = require('./views/page');

const VIEWS = path.join(__dirname, 'views');
const VISITORS = ['browser', 'google', 'facebook'];

function buildPages(content) {
  for (const visitor of VISITORS) {
    const file = path.join(VIEWS, `${visitor}.html`);
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, renderPage(content, visitor));
    fs.renameSync(tmp, file); // swap in the finished file so a visitor never gets half a page
  }
}

module.exports = { buildPages };

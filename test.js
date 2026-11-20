const { detect } = require('./detect');

const cases = [
  ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'facebook'],
  ['meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', 'facebook'],
  ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'google'],
  ['Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', 'browser'],
];

for (const [ua, expected] of cases) {
  const got = detect(ua);
  console.log(got === expected ? 'PASS' : 'FAIL', expected, '->', got);
}
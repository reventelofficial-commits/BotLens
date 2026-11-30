const { detect, isBot } = require('./detect');

const cases = [
  ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'facebook', true],
  ['meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)', 'facebook', true],
  ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'google', true],
  ['Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'browser', true],
  ['curl/8.7.1', 'browser', true],
  ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/130.0 Safari/537.36', 'browser', true],
  ['', 'browser', true],
  ['Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', 'browser', false],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]', 'browser', false],
  ['Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 Line/14.0.0', 'browser', false],
];

let failed = 0;
for (const [ua, type, bot] of cases) {
  const ok = detect(ua) === type && isBot(ua) === bot;
  if (!ok) failed++;
  console.log(ok ? 'PASS' : 'FAIL', type, bot ? 'bot' : 'human', '->', detect(ua), isBot(ua) ? 'bot' : 'human', ua.slice(0, 50));
}
process.exitCode = failed ? 1 : 0;

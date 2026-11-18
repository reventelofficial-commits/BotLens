/**
 * Unit tests for the User-Agent classifier. Run with `npm test`.
 * The UA strings here are the same ones used in the README curl examples.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyUserAgent } = require('../src/lib/classify');

const cases = [
  ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'facebook', 'facebookexternalhit'],
  ['Facebot', 'facebook', 'Facebot'],
  ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'googlebot', 'Googlebot'],
  ['Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'googlebot', 'Googlebot'],
  ['Googlebot-Image/1.0', 'googlebot', 'Googlebot'],
  ['Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)', 'googlebot', 'Google-InspectionTool'],
  ['Mozilla/5.0 (compatible; GoogleOther)', 'googlebot', 'GoogleOther'],
  ['AdsBot-Google (+http://www.google.com/adsbot.html)', 'google_adsbot', 'AdsBot-Google'],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)', 'google_adsbot', 'AdsBot-Google-Mobile'],
  ['Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'bingbot', 'bingbot'],
  ['Twitterbot/1.0', 'other_bot', 'Twitterbot'],
  ['Mozilla/5.0 (compatible; SomeNewCrawler/1.0; +https://example.com/crawler)', 'other_bot', 'unknown bot'],
  ['curl/8.7.1', 'other_bot', 'curl'],
  ['', 'other_bot', '(empty user agent)'],
  ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'human', 'browser'],
  ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', 'human', 'browser'],
];

for (const [ua, type, name] of cases) {
  test(`${type}: ${ua.slice(0, 60) || '(empty)'}`, () => {
    const r = classifyUserAgent(ua);
    assert.equal(r.type, type);
    assert.equal(r.name, name);
    assert.equal(r.isBot, type !== 'human');
  });
}

test('Google and Bing signatures carry verify domains; Facebook does not', () => {
  assert.ok(classifyUserAgent('Googlebot/2.1').verifyDomains.includes('googlebot.com'));
  assert.ok(classifyUserAgent('AdsBot-Google').verifyDomains.includes('google.com'));
  assert.deepEqual(classifyUserAgent('bingbot/2.0').verifyDomains, ['search.msn.com']);
  assert.equal(classifyUserAgent('facebookexternalhit/1.1').verifyDomains, null);
});

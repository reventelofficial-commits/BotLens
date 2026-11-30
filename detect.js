// Classifies a request by its User-Agent: "facebook", "google" or "browser",
// and tells known bots apart from people for the stats (isBot).
// User-Agents can be faked; this is fine for choosing what to render and for
// keeping crawlers out of the stats, not for security.

const FACEBOOK = /facebookexternalhit|facebookcatalog|Facebot|meta-externalagent|meta-externalfetcher|meta-externalads/i;
const GOOGLE = /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google|Mediapartners-Google|APIs-Google|Google-Extended/i;
// Other crawlers, link previewers, scripts and headless browsers.
const OTHER_BOTS = /bot\b|bot\/|crawl|spider|slurp|bingpreview|headlesschrome|phantomjs|lighthouse|pagespeed|curl\/|wget\/|python-requests|python-urllib|aiohttp|go-http-client|okhttp|java\/|node-fetch|axios\/|scrapy|httpclient|whatsapp|telegrambot|discordbot|slackbot|twitterbot|linkedinbot|embedly|skypeuripreview/i;

function detect(userAgent = '') {
  if (FACEBOOK.test(userAgent)) return 'facebook';
  if (GOOGLE.test(userAgent)) return 'google';
  return 'browser';
}

function isBot(userAgent = '') {
  return !userAgent || detect(userAgent) !== 'browser' || OTHER_BOTS.test(userAgent);
}

module.exports = { detect, isBot };

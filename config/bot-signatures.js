/**
 * Bot signatures
 * ==============
 * Edit this file to add, remove or re-order crawlers. Nothing else needs to change.
 *
 * How matching works (see src/lib/classify.js):
 *   1. `signatures` are checked IN ORDER against the User-Agent; the first match wins.
 *      Put more specific patterns first (e.g. "AdsBot-Google-Mobile" before "AdsBot-Google").
 *   2. If nothing matches, `genericBotPattern` catches unlisted crawlers as "other_bot".
 *   3. Everything else is classified as "human".
 *
 * `verifyDomains` (optional): if set, the request IP can be checked with reverse DNS
 * (IP -> hostname -> IP). The hostname must end with one of these domains, otherwise
 * the visit is flagged as a fake bot. Sources:
 *   Google: https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot
 *   Bing:   https://www.bing.com/webmasters/help/how-to-verify-bingbot-3905dc26
 * Facebook does not publish rDNS hostnames (it is verified by IP range / ASN AS32934),
 * so it has no verifyDomains here.
 */

// Display metadata for each category. `color` is used by the dashboard chart.
const categories = {
  facebook:      { label: 'Facebook crawler',  color: '#1877f2' },
  googlebot:     { label: 'Googlebot',         color: '#34a853' },
  google_adsbot: { label: 'Google AdsBot',     color: '#fbbc05' },
  bingbot:       { label: 'Bingbot',           color: '#00a4ef' },
  other_bot:     { label: 'Other bot',         color: '#9b59b6' },
  human:         { label: 'Human browser',     color: '#7f8c8d' },
};

const GOOGLE_DOMAINS = ['googlebot.com', 'google.com', 'googleusercontent.com'];
const BING_DOMAINS = ['search.msn.com'];

const signatures = [
  // --- Facebook / Meta ------------------------------------------------------
  // Link-preview fetcher used when a URL is shared on Facebook, Messenger, etc.
  { name: 'facebookexternalhit', category: 'facebook', pattern: /facebookexternalhit/i },
  { name: 'Facebot',             category: 'facebook', pattern: /Facebot/i },

  // --- Google Ads (must come before Googlebot) ------------------------------
  { name: 'AdsBot-Google-Mobile', category: 'google_adsbot', pattern: /AdsBot-Google-Mobile/i, verifyDomains: GOOGLE_DOMAINS },
  { name: 'AdsBot-Google',        category: 'google_adsbot', pattern: /AdsBot-Google/i,        verifyDomains: GOOGLE_DOMAINS },

  // --- Google Search --------------------------------------------------------
  // Matches Googlebot, Googlebot-Image, Googlebot-Video, Googlebot-News, and the
  // smartphone crawler (which uses a Chrome UA containing "Googlebot/2.1").
  { name: 'Googlebot', category: 'googlebot', pattern: /Googlebot/i, verifyDomains: GOOGLE_DOMAINS },
  // Used by the Rich Results Test and Search Console "URL Inspection > Test live URL".
  // Its UA does NOT contain "Googlebot", so it needs its own entry.
  { name: 'Google-InspectionTool', category: 'googlebot', pattern: /Google-InspectionTool/i, verifyDomains: GOOGLE_DOMAINS },
  // Google's generic crawler for R&D / one-off fetches.
  { name: 'GoogleOther', category: 'googlebot', pattern: /GoogleOther/i, verifyDomains: GOOGLE_DOMAINS },

  // --- Bing -----------------------------------------------------------------
  { name: 'bingbot', category: 'bingbot', pattern: /bingbot/i, verifyDomains: BING_DOMAINS },

  // --- Other well-known bots (all grouped as "other_bot") -------------------
  { name: 'meta-externalagent', category: 'other_bot', pattern: /meta-externalagent/i },
  { name: 'Twitterbot',   category: 'other_bot', pattern: /Twitterbot/i },
  { name: 'LinkedInBot',  category: 'other_bot', pattern: /LinkedInBot/i },
  { name: 'Slackbot',     category: 'other_bot', pattern: /Slackbot/i },
  { name: 'Discordbot',   category: 'other_bot', pattern: /Discordbot/i },
  { name: 'WhatsApp',     category: 'other_bot', pattern: /WhatsApp/i },
  { name: 'TelegramBot',  category: 'other_bot', pattern: /TelegramBot/i },
  { name: 'Pinterestbot', category: 'other_bot', pattern: /Pinterest(bot)?/i },
  { name: 'Applebot',     category: 'other_bot', pattern: /Applebot/i },
  { name: 'DuckDuckBot',  category: 'other_bot', pattern: /DuckDuck(Go-Favicons-)?Bot/i },
  { name: 'YandexBot',    category: 'other_bot', pattern: /YandexBot/i },
  { name: 'Baiduspider',  category: 'other_bot', pattern: /Baiduspider/i },
  { name: 'GPTBot',       category: 'other_bot', pattern: /GPTBot|ChatGPT-User|OAI-SearchBot/i },
  { name: 'ClaudeBot',    category: 'other_bot', pattern: /ClaudeBot|Claude-User|Claude-SearchBot/i },
  { name: 'PerplexityBot',category: 'other_bot', pattern: /PerplexityBot/i },
  { name: 'AhrefsBot',    category: 'other_bot', pattern: /AhrefsBot/i },
  { name: 'SemrushBot',   category: 'other_bot', pattern: /SemrushBot/i },
  // Command-line / scripting clients - not crawlers, but definitely not browsers.
  { name: 'curl',         category: 'other_bot', pattern: /^curl\//i },
  { name: 'wget',         category: 'other_bot', pattern: /^Wget\//i },
  { name: 'python',       category: 'other_bot', pattern: /python-requests|python-urllib|aiohttp|httpx/i },
  { name: 'HeadlessChrome', category: 'other_bot', pattern: /HeadlessChrome/i },
];

// Fallback for crawlers not listed above. Real browser UAs never contain these words.
const genericBotPattern = /bot\b|crawl|spider|slurp|scrape|fetcher/i;

module.exports = { categories, signatures, genericBotPattern };

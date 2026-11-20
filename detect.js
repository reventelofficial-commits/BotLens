// Classifies a request by its User-Agent: "facebook", "google" or "browser".
// User-Agents can be faked; this is fine for choosing what to render, not for security.

const FACEBOOK = /facebookexternalhit|facebookcatalog|Facebot|meta-externalagent|meta-externalfetcher|meta-externalads/i;
const GOOGLE = /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google|Mediapartners-Google|APIs-Google|Google-Extended/i;

function detect(userAgent = '') {
  if (FACEBOOK.test(userAgent)) return 'facebook';
  if (GOOGLE.test(userAgent)) return 'google';
  return 'browser';
}

module.exports = { detect };

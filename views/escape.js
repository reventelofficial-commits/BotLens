// Escape text before putting it into HTML, so content like "<script>" shows as text.
function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Safe JSON for inside <script type="application/ld+json">.
function jsonForScript(data) {
  return JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
}

function formatPrice(price, currency) {
  return !currency || currency === 'USD' ? `$${price}` : `${price} ${currency}`;
}

module.exports = { esc, jsonForScript, formatPrice };

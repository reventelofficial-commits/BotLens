/** Tiny HTML helpers so we don't need a template engine. */

/** Escape a value for safe use in HTML text and attribute values. */
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Serialise data for an inline <script> block without allowing "</script>" breakouts. */
function jsonForScript(data) {
  // Escaping "<" prevents a "</script>" inside the data from closing the tag.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

module.exports = { esc, jsonForScript };

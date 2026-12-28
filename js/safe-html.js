// Text that comes from a Google sheet (reviews, promo banner) is never trusted as HTML.
function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/&(?![a-z]+;|#\d+;)/gi, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// Links from a sheet: web, mail or a page on this site. Anything else (javascript:, data:) is dropped.
function safeUrl(v) {
  const u = String(v == null ? '' : v).trim();
  // every & is escaped, so the browser cannot turn &colon; or &#58; back into a colon after this check
  return /^(https?:|mailto:)/i.test(u) || !/^[^/?#]*:/.test(u) ? u.replace(/&/g, '&amp;') : '';
}
// The promo banner may use bold, italics, line breaks and plain links. Everything else is shown as text.
function safeHtml(v) {
  return escapeHtml(v)
    .replace(/&lt;(\/?(?:b|strong|i|em|br))\s*\/?&gt;/gi, '<$1>')
    .replace(/&lt;a href=(&quot;|&#39;)((?:https:\/\/|mailto:|\/(?!\/))(?:(?!&quot;|&#39;|&lt;|&gt;)\S)*)\1&gt;([\s\S]*?)&lt;\/a&gt;/gi,
      '<a href="$2">$3</a>');
}
if (typeof module !== 'undefined') module.exports = { escapeHtml, safeUrl, safeHtml };

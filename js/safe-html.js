// Text that comes from a Google sheet (reviews, promo banner) is never trusted as HTML.
function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/&(?![a-z]+;|#\d+;)/gi, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// The promo banner may use bold, italics, line breaks and plain links. Everything else is shown as text.
function safeHtml(v) {
  return escapeHtml(v)
    .replace(/&lt;(\/?(?:b|strong|i|em|br))\s*\/?&gt;/gi, '<$1>')
    .replace(/&lt;a href=(&quot;|&#39;)((?:https:\/\/|mailto:|\/(?!\/))(?:(?!&quot;|&#39;|&lt;|&gt;)\S)*)\1&gt;([\s\S]*?)&lt;\/a&gt;/gi,
      '<a href="$2">$3</a>');
}
if (typeof module !== 'undefined') module.exports = { escapeHtml, safeHtml };

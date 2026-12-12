'use strict';
/*
 * Formatted text blocks: only a small, safe set of HTML is ever stored or sent to students.
 * Colours, sizes and alignment are CSS classes (never style="…"), so they also work under the
 * site's strict Content-Security-Policy. Keep these lists in step with src/lib/richtext.js.
 */
const sanitizeHtml = require('sanitize-html');

const COLORS = ['red', 'green', 'gold', 'blue', 'purple', 'pink'];
const HIGHLIGHTS = ['yellow', 'green', 'pink', 'blue'];
const SIZES = ['sm', 'lg', 'xl'];
const ALIGNS = ['left', 'center', 'right'];
const BOX_STYLES = ['plain', 'verse', 'green', 'red', 'blue'];

const SPAN_CLASSES = [...COLORS.map((c) => `rt-c-${c}`), ...HIGHLIGHTS.map((h) => `rt-hl-${h}`), ...SIZES.map((s) => `rt-s-${s}`)];
const BLOCK_CLASSES = ALIGNS.map((a) => `rt-a-${a}`);

const OPTIONS = {
  allowedTags: ['p', 'div', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li', 'span'],
  allowedAttributes: {},
  allowedClasses: { span: SPAN_CLASSES, p: BLOCK_CLASSES, div: BLOCK_CLASSES, li: BLOCK_CLASSES },
  disallowedTagsMode: 'discard',
};

const MAX_LENGTH = 20000;

/** Returns safe HTML for a text block. */
function cleanRichText(html) {
  if (typeof html !== 'string' || !html) return '';
  const clean = sanitizeHtml(html.slice(0, MAX_LENGTH), OPTIONS)
    .replace(/<(p|div)(?: class="[^"]*")?><\/\1>/g, '') // empty paragraphs the browser leaves behind (an empty line is <p><br></p>)
    .trim();
  // Nothing visible left (e.g. "<p><br></p>")? Store it as empty.
  return clean.replace(/<[^>]*>|&nbsp;|\s/g, '') ? clean : '';
}

const cleanBoxStyle = (v) => (BOX_STYLES.includes(v) ? v : 'plain');

module.exports = { cleanRichText, cleanBoxStyle, BOX_STYLES };

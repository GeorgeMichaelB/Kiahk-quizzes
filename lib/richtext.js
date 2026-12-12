'use strict';
/*
 * Formatted text blocks: only a small, safe set of HTML is ever stored or sent to students.
 * Colours, sizes and alignment are CSS classes (never style="…"), so they also work under the
 * site's strict Content-Security-Policy. Keep these lists in step with src/components/RichText.jsx.
 *
 * The cleaner has no dependencies: it rebuilds the HTML from scratch, writing only allowed tags
 * (with nothing but allowed classes) and escaping all other text, so nothing else can get through.
 */

const COLORS = ['red', 'green', 'gold', 'blue', 'purple', 'pink'];
const HIGHLIGHTS = ['yellow', 'green', 'pink', 'blue'];
const SIZES = ['sm', 'lg', 'xl'];
const ALIGNS = ['left', 'center', 'right'];
const BOX_STYLES = ['plain', 'verse', 'green', 'red', 'blue'];

const SPAN_CLASSES = new Set([...COLORS.map((c) => `rt-c-${c}`), ...HIGHLIGHTS.map((h) => `rt-hl-${h}`), ...SIZES.map((s) => `rt-s-${s}`)]);
const BLOCK_CLASSES = new Set(ALIGNS.map((a) => `rt-a-${a}`));
const ALLOWED = {
  p: BLOCK_CLASSES,
  div: BLOCK_CLASSES,
  li: BLOCK_CLASSES,
  ul: null,
  ol: null,
  span: SPAN_CLASSES,
  b: null,
  strong: null,
  i: null,
  em: null,
  u: null,
  s: null,
  strike: null,
};
const VOID = new Set(['br']);
const BLOCKS = new Set(['p', 'div', 'ul', 'ol']);
/** Tags whose content is dropped together with the tag. */
const DROP_WITH_CONTENT = new Set(['script', 'style', 'textarea', 'noscript', 'iframe', 'object', 'embed', 'template', 'title', 'svg', 'math', 'select', 'option', 'xmp', 'noembed', 'noframes', 'plaintext']);

const MAX_LENGTH = 20000;
const ENTITY = /^&(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});/;

function escapeText(text) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '&') {
      const m = ENTITY.exec(text.slice(i, i + 40));
      if (m) {
        out += m[0];
        i += m[0].length - 1;
      } else out += '&amp;';
    } else if (c === '<') out += '&lt;';
    else if (c === '>') out += '&gt;';
    else if (c === '"') out += '&quot;';
    else out += c;
  }
  return out;
}

/** The allowed classes found in a tag's attribute text. */
function allowedClasses(attrs, allowed) {
  if (!allowed) return [];
  const m = /(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(attrs);
  if (!m) return [];
  const list = (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/).filter((c) => allowed.has(c));
  return [...new Set(list)];
}

function sanitize(html) {
  let out = '';
  const stack = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      out += escapeText(html.slice(i));
      break;
    }
    out += escapeText(html.slice(i, lt));
    // Comments and <!doctype …> / <?…>: dropped.
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    // Like a browser: a tag starts with '<' or '</' directly followed by a letter ("< b" is just text).
    const tag = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)(?=[\s/>])([^<>]*)>/.exec(html.slice(lt, lt + 2000));
    if (!tag) {
      if (/^<[!?]/.test(html.slice(lt, lt + 2))) {
        const end = html.indexOf('>', lt);
        i = end === -1 ? html.length : end + 1;
      } else {
        out += '&lt;';
        i = lt + 1;
      }
      continue;
    }
    i = lt + tag[0].length;
    const closing = tag[1] === '/';
    const name = tag[2].toLowerCase();

    if (DROP_WITH_CONTENT.has(name)) {
      if (!closing && !/\/\s*$/.test(tag[3])) {
        const re = new RegExp(`</${name}\\b[^>]*>`, 'ig');
        re.lastIndex = i;
        const m = re.exec(html);
        i = m ? m.index + m[0].length : html.length;
      }
      continue;
    }
    if (VOID.has(name)) {
      if (!closing) out += '<br>';
      continue;
    }
    if (!(name in ALLOWED)) continue; // other tags: dropped, their text kept

    if (closing) {
      const at = stack.lastIndexOf(name);
      if (at === -1) continue; // stray closing tag
      while (stack.length > at) out += `</${stack.pop()}>`;
    } else {
      // HTML's own rules: a paragraph, list or div closes an open <p>; a new <li> closes the open <li> of its list.
      if (BLOCKS.has(name) && stack.includes('p')) {
        const at = stack.lastIndexOf('p');
        while (stack.length > at) out += `</${stack.pop()}>`;
      }
      if (name === 'li') {
        const li = stack.lastIndexOf('li');
        if (li !== -1 && li > Math.max(stack.lastIndexOf('ul'), stack.lastIndexOf('ol'))) {
          while (stack.length > li) out += `</${stack.pop()}>`;
        }
      }
      const classes = allowedClasses(tag[3], ALLOWED[name]);
      out += classes.length ? `<${name} class="${classes.join(' ')}">` : `<${name}>`;
      stack.push(name);
    }
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}

/** Returns safe HTML for a text block. */
function cleanRichText(html) {
  if (typeof html !== 'string' || !html) return '';
  const clean = sanitize(html.slice(0, MAX_LENGTH))
    .replace(/<(p|div)(?: class="[^"]*")?><\/\1>/g, '') // empty paragraphs the browser leaves behind (an empty line is <p><br></p>)
    .trim();
  // Nothing visible left (e.g. "<p><br></p>")? Store it as empty.
  return clean.replace(/<[^>]*>|&nbsp;|\s/g, '') ? clean : '';
}

const cleanBoxStyle = (v) => (BOX_STYLES.includes(v) ? v : 'plain');

module.exports = { cleanRichText, cleanBoxStyle, BOX_STYLES };

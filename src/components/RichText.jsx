/*
 * Formatted text blocks.
 *  - <RichText html style />       shows a text block to students (the HTML was cleaned by the server)
 *  - <RichTextEditor html onChange /> the admin's editor: bold, italic, underline, strike, lists,
 *    alignment, colours, highlight and size.
 * Formatting is stored as CSS classes (never style="…"), the same list the server allows in lib/richtext.js.
 */
import { useEffect, useRef, useState } from 'react';

export const COLORS = [
  { key: 'red', label: 'Red', hex: '#e53935' },
  { key: 'green', label: 'Green', hex: '#16a34a' },
  { key: 'gold', label: 'Gold', hex: '#d97706' },
  { key: 'blue', label: 'Blue', hex: '#2563eb' },
  { key: 'purple', label: 'Purple', hex: '#7c3aed' },
  { key: 'pink', label: 'Pink', hex: '#db2777' },
];
export const HIGHLIGHTS = [
  { key: 'yellow', label: 'Yellow', hex: '#fff1a6' },
  { key: 'green', label: 'Green', hex: '#c9f2d6' },
  { key: 'pink', label: 'Pink', hex: '#ffd3e6' },
  { key: 'blue', label: 'Blue', hex: '#cfe3ff' },
];
export const SIZES = [
  { key: 'sm', label: 'Small' },
  { key: '', label: 'Normal' },
  { key: 'lg', label: 'Big' },
  { key: 'xl', label: 'Huge' },
];
export const BOX_STYLES = [
  { key: 'plain', label: 'Plain' },
  { key: 'verse', label: '📜 Verse' },
  { key: 'green', label: '🎄 Green' },
  { key: 'red', label: '🎅 Red' },
  { key: 'blue', label: '❄ Blue' },
];

const GROUPS = {
  c: COLORS.map((c) => 'rt-c-' + c.key),
  hl: HIGHLIGHTS.map((h) => 'rt-hl-' + h.key),
  s: ['rt-s-sm', 'rt-s-lg', 'rt-s-xl'],
};
const ALIGN_CLASSES = ['rt-a-left', 'rt-a-center', 'rt-a-right'];

/** True when the HTML has no visible text. */
export const isEmptyRich = (html) => !String(html || '').replace(/<[^>]*>|&nbsp;|\s/g, '');

export function RichText({ html, style = 'plain' }) {
  if (isEmptyRich(html)) return null;
  return (
    <div className={'card text-block tb-' + style}>
      <div className="rich" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

/* ---------------- editor helpers ---------------- */

/** The text nodes inside the range, split so that each lies fully inside it. */
function selectedTextNodes(range) {
  const { startContainer: sc, startOffset: so, endContainer: ec, endOffset: eo } = range;
  if (sc === ec && sc.nodeType === Node.TEXT_NODE) {
    let node = sc;
    if (eo < node.length) node.splitText(eo);
    if (so > 0) node = node.splitText(so);
    return [node];
  }
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const t = walker.currentNode;
    if (t.length && range.intersectsNode(t)) nodes.push(t);
  }
  return nodes
    .map((t) => {
      let node = t;
      if (t === ec && eo < t.length) t.splitText(eo);
      if (t === sc && so > 0) node = t.splitText(so);
      return node;
    })
    .filter((t) => t.length > 0);
}

/** A toolbar button. It must not take the focus away from the text (that would lose the selection). */
function Btn({ title, onClick, children, className = '' }) {
  return (
    <button type="button" className={'rt-btn ' + className} title={title} aria-label={title}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

function unwrapIfBare(span) {
  if (span.nodeName === 'SPAN' && !span.className) span.replaceWith(...span.childNodes);
}

export function RichTextEditor({ html, onChange, placeholder = 'Write your text here…', boxStyle = 'plain' }) {
  const ref = useRef(null);
  const saved = useRef(null);
  const [empty, setEmpty] = useState(isEmptyRich(html));

  // Fill the editor once; after that the editor owns its content (re-filling would jump the cursor).
  useEffect(() => {
    ref.current.innerHTML = isEmptyRich(html) ? '<p><br></p>' : html;
  }, []);

  // Remember the selection, so toolbar buttons still know it after the phone keyboard closes.
  useEffect(() => {
    const onSel = () => {
      const sel = window.getSelection();
      if (sel.rangeCount && ref.current && ref.current.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        saved.current = sel.getRangeAt(0).cloneRange();
      }
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  function emit() {
    const el = ref.current;
    const isEmpty = isEmptyRich(el.innerHTML) && !el.querySelector('li');
    setEmpty(isEmpty);
    onChange(isEmpty ? '' : el.innerHTML);
  }

  /** Puts the focus and the last selection back into the editor. Returns the range. */
  function restore() {
    const el = ref.current;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const sel = window.getSelection();
    if (saved.current && el.contains(saved.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
    return sel.rangeCount ? sel.getRangeAt(0) : null;
  }

  function command(name, value) {
    restore();
    document.execCommand('styleWithCSS', false, false);
    document.execCommand(name, false, value);
    emit();
  }

  /** Colour / highlight / size: set one class of the group on the selected text ('' removes it). */
  function applyClass(group, cls) {
    const range = restore();
    if (!range || range.collapsed) return flash('Select some text first');
    const nodes = selectedTextNodes(range);
    for (const node of nodes) {
      // Remove this group's classes from the spans around the text…
      for (let p = node.parentNode; p && p !== ref.current; p = p.parentNode) {
        if (p.nodeName === 'SPAN' && p.childNodes.length === 1) {
          p.classList.remove(...GROUPS[group]);
          if (cls) {
            p.classList.add(cls);
            break;
          }
        }
      }
      // …then wrap it in a new span if it did not get the class already.
      if (cls && !(node.parentNode.nodeName === 'SPAN' && node.parentNode.classList.contains(cls))) {
        const span = document.createElement('span');
        span.className = cls;
        node.replaceWith(span);
        span.appendChild(node);
      }
    }
    ref.current.querySelectorAll('span').forEach(unwrapIfBare);
    if (nodes.length) {
      const sel = window.getSelection();
      const r = document.createRange();
      r.setStartBefore(nodes[0]);
      r.setEndAfter(nodes[nodes.length - 1]);
      sel.removeAllRanges();
      sel.addRange(r);
      saved.current = r.cloneRange();
    }
    emit();
  }

  /** Text alignment for the paragraphs in the selection. */
  function align(cls) {
    let range = restore();
    if (!range) return;
    const blockOf = (n) => {
      const el = n.nodeType === Node.ELEMENT_NODE ? n : n.parentElement;
      const b = el && el.closest('p, div, li');
      return b && b !== ref.current && ref.current.contains(b) ? b : null;
    };
    // Text typed straight into the editor has no paragraph yet: make one.
    if (!blockOf(range.startContainer)) {
      document.execCommand('formatBlock', false, 'p');
      range = window.getSelection().getRangeAt(0);
    }
    const blocks = new Set();
    for (const t of range.collapsed ? [range.startContainer] : selectedTextNodes(range)) {
      const b = blockOf(t);
      if (b) blocks.add(b);
    }
    for (const b of blocks) {
      b.classList.remove(...ALIGN_CLASSES);
      if (cls) b.classList.add(cls);
      if (!b.className) b.removeAttribute('class');
    }
    emit();
  }

  /** Removes colours, sizes, highlight, bold… from the selection, keeping the text. */
  function clearFormatting() {
    const range = restore();
    if (!range || range.collapsed) return flash('Select some text first');
    document.execCommand('removeFormat');
    const r2 = window.getSelection().getRangeAt(0);
    for (const node of selectedTextNodes(r2)) {
      for (let p = node.parentNode; p && p !== ref.current; p = p.parentNode) {
        if (p.nodeName === 'SPAN' && p.childNodes.length === 1) p.removeAttribute('class');
      }
    }
    ref.current.querySelectorAll('span').forEach(unwrapIfBare);
    emit();
  }

  const [hint, setHint] = useState('');
  const hintTimer = useRef(null);
  function flash(text) {
    setHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(''), 1800);
  }

  return (
    <div className="rt-wrap">
      <div className="rt-toolbar" role="toolbar" aria-label="Text formatting">
        <div className="rt-group">
          <Btn title="Bold" onClick={() => command('bold')}><b>B</b></Btn>
          <Btn title="Italic" onClick={() => command('italic')}><i>I</i></Btn>
          <Btn title="Underline" onClick={() => command('underline')}><u>U</u></Btn>
          <Btn title="Strikethrough" onClick={() => command('strikeThrough')}><s>S</s></Btn>
        </div>
        <div className="rt-group">
          <Btn title="Bullet list" onClick={() => command('insertUnorderedList')}>• ≡</Btn>
          <Btn title="Numbered list" onClick={() => command('insertOrderedList')}>1.≡</Btn>
        </div>
        <div className="rt-group">
          <Btn title="Align left" onClick={() => align('rt-a-left')}>⇤</Btn>
          <Btn title="Center" onClick={() => align('rt-a-center')}>↔</Btn>
          <Btn title="Align right" onClick={() => align('rt-a-right')}>⇥</Btn>
        </div>
        <div className="rt-group">
          {SIZES.map((s) => (
            <Btn key={s.label} title={'Size: ' + s.label} className={'rt-size rt-size-' + (s.key || 'md')}
              onClick={() => applyClass('s', s.key ? 'rt-s-' + s.key : '')}>A</Btn>
          ))}
        </div>
        <div className="rt-group">
          <span className="rt-label">Color</span>
          <Btn title="Normal color" className="rt-swatch rt-none" onClick={() => applyClass('c', '')}>✕</Btn>
          {COLORS.map((c) => (
            <Btn key={c.key} title={'Color: ' + c.label} className={'rt-swatch rt-c-bg-' + c.key} onClick={() => applyClass('c', 'rt-c-' + c.key)} />
          ))}
        </div>
        <div className="rt-group">
          <span className="rt-label">Highlight</span>
          <Btn title="No highlight" className="rt-swatch rt-none" onClick={() => applyClass('hl', '')}>✕</Btn>
          {HIGHLIGHTS.map((h) => (
            <Btn key={h.key} title={'Highlight: ' + h.label} className={'rt-swatch rt-hl-' + h.key} onClick={() => applyClass('hl', 'rt-hl-' + h.key)} />
          ))}
          <Btn title="Clear formatting" className="rt-clear" onClick={clearFormatting}>⌫ Clear</Btn>
        </div>
      </div>
      <div className={'text-block tb-' + boxStyle + ' rt-box'}>
        <div
          ref={ref}
          className={'rich rt-editor' + (empty ? ' is-empty' : '')}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Text"
          data-placeholder={placeholder}
          onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')}
          onInput={emit}
          onPaste={(e) => {
            // Paste as plain text, so no outside formatting comes in.
            e.preventDefault();
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          }}
        />
      </div>
      {hint && <p className="desc warn rt-hint">{hint}</p>}
    </div>
  );
}

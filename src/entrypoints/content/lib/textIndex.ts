/**
 * The page's text with whitespace collapsed, as selectors are compared, and
 * where each character sits in the DOM. Ported from the web app's reader
 * (anchorTextQuote.ts), indexing the whole page instead of an article, so a
 * passage saved in either one anchors in the other.
 */

export interface TextIndex {
  text: string;
  nodes: Text[];
  /** Per normalized character: index into `nodes` */
  nodeAt: number[];
  /** Per normalized character: offset inside its node */
  offsetAt: number[];
}

export interface QuoteSelector {
  exact: string;
  prefix?: string;
  suffix?: string;
}

export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** How much surrounding text a new selector captures, each side. */
const CONTEXT_LENGTH = 32;

/** Text that isn't on the page, or isn't the page's own. */
const SKIPPED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEMPLATE",
  "TEXTAREA",
]);

// A selection's text breaks lines between blocks and at <br>, which the
// DOM's own text doesn't, so a space stands in for each
const BLOCK_SELECTOR = [
  "address, article, aside, blockquote, dd, details, div, dl, dt",
  "figcaption, figure, footer, h1, h2, h3, h4, h5, h6, header, hr, li",
  "main, nav, ol, p, pre, section, summary, table, td, th, tr, ul",
].join(", ");

export function buildTextIndex(
  root: Node = document.body ?? document.documentElement,
): TextIndex {
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) =>
        node.nodeType === Node.ELEMENT_NODE &&
        SKIPPED_TAGS.has((node as Element).tagName)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    },
  );
  const nodes: Text[] = [];
  const nodeAt: number[] = [];
  const offsetAt: number[] = [];
  let text = "";
  // Leading whitespace is dropped, so start as if after a space
  let lastWasSpace = true;
  let lastBlock: Element | null = null;
  let afterBreak = false;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if ((node as Element).tagName === "BR") afterBreak = true;
      continue;
    }
    const textNode = node as Text;
    const data = textNode.data;
    const nodeIndex = nodes.push(textNode) - 1;
    const block = textNode.parentElement?.closest(BLOCK_SELECTOR) ?? null;
    if ((block !== lastBlock || afterBreak) && !lastWasSpace) {
      text += " ";
      nodeAt.push(nodeIndex);
      offsetAt.push(0);
      lastWasSpace = true;
    }
    lastBlock = block;
    afterBreak = false;
    for (let i = 0; i < data.length; i++) {
      const char = data.charAt(i);
      const isSpace = /\s/.test(char);
      if (isSpace && lastWasSpace) continue;
      text += isSpace ? " " : char;
      nodeAt.push(nodeIndex);
      offsetAt.push(i);
      lastWasSpace = isSpace;
    }
  }

  return { text, nodes, nodeAt, offsetAt };
}

function commonSuffixLength(a: string, b: string) {
  let n = 0;
  while (
    n < a.length &&
    n < b.length &&
    a[a.length - 1 - n] === b[b.length - 1 - n]
  )
    n++;
  return n;
}

function commonPrefixLength(a: string, b: string) {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

/**
 * Finds a selector's passage in the index. Repeated text is told apart by
 * how much of the prefix and suffix match around each occurrence.
 */
export function anchorTextQuote(
  index: TextIndex,
  selector: QuoteSelector,
): { start: number; end: number } | null {
  const exact = normalize(selector.exact);
  if (!exact) return null;

  const prefix = normalize(selector.prefix ?? "");
  const suffix = normalize(selector.suffix ?? "");

  let best: { start: number; score: number } | null = null;
  for (
    let start = index.text.indexOf(exact);
    start !== -1;
    start = index.text.indexOf(exact, start + 1)
  ) {
    // The selection was trimmed, so a boundary space may sit either side
    const before = index.text
      .slice(Math.max(0, start - prefix.length - 1), start)
      .trimEnd();
    const after = index.text
      .slice(start + exact.length, start + exact.length + suffix.length + 1)
      .trimStart();
    const score =
      commonSuffixLength(before, prefix) + commonPrefixLength(after, suffix);
    if (!best || score > best.score) best = { start, score };
  }

  return best && { start: best.start, end: best.start + exact.length };
}

/** The text node holding a normalized character, and its offset there. */
function pointAt(index: TextIndex, i: number): [Text, number] {
  return [index.nodes[index.nodeAt[i]!]!, index.offsetAt[i]!];
}

/** A DOM range over normalized offsets [start, end) */
export function toRange(index: TextIndex, start: number, end: number): Range {
  const range = document.createRange();
  range.setStart(...pointAt(index, start));
  const [endNode, endOffset] = pointAt(index, end - 1);
  range.setEnd(endNode, endOffset + 1);
  return range;
}

/**
 * The line boxes of a range, text only: a range's own client rects would
 * include the boxes of whole elements it spans, such as paragraphs. In
 * viewport coordinates.
 */
export function textRects(range: Range): DOMRect[] {
  const rects: DOMRect[] = [];
  const walker = document.createTreeWalker(
    range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
  );
  // A range inside one text node walks nothing below it
  let node: Node | null =
    range.commonAncestorContainer.nodeType === Node.TEXT_NODE
      ? range.commonAncestorContainer
      : walker.nextNode();
  for (; node; node = walker.nextNode()) {
    if (!range.intersectsNode(node)) continue;
    const text = node as Text;
    const part = document.createRange();
    part.setStart(text, text === range.startContainer ? range.startOffset : 0);
    part.setEnd(
      text,
      text === range.endContainer ? range.endOffset : text.data.length,
    );
    for (const rect of Array.from(part.getClientRects())) {
      if (rect.width > 0 && rect.height > 0) rects.push(rect);
    }
    if (node === range.commonAncestorContainer) break;
  }
  return mergeLines(rects);
}

/** Joins the pieces of one line, such as text either side of a link */
function mergeLines(rects: DOMRect[]): DOMRect[] {
  const merged: DOMRect[] = [];
  for (const rect of rects) {
    const last = merged.at(-1);
    const sameLine =
      last &&
      rect.top < last.bottom &&
      rect.bottom > last.top &&
      rect.left <= last.right + 2;
    if (!last || !sameLine) {
      merged.push(rect);
      continue;
    }
    const top = Math.min(last.top, rect.top);
    const left = Math.min(last.left, rect.left);
    merged[merged.length - 1] = new DOMRect(
      left,
      top,
      Math.max(last.right, rect.right) - left,
      Math.max(last.bottom, rect.bottom) - top,
    );
  }
  return merged;
}

/**
 * The range's [start, end) in index characters. A character is in the range
 * when the point before it is at or past the start, and the point after it
 * is not past the end (comparePoint counts both boundaries as inside).
 */
function rangeInIndex(index: TextIndex, range: Range) {
  const firstWhere = (test: (i: number) => boolean) => {
    let lo = 0;
    let hi = index.text.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (test(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  return {
    start: firstWhere((i) => range.comparePoint(...pointAt(index, i)) >= 0),
    end: firstWhere((i) => {
      const [node, offset] = pointAt(index, i);
      return range.comparePoint(node, Math.min(offset + 1, node.length)) > 0;
    }),
  };
}

/**
 * Builds a TextQuoteSelector for a selection: the exact quote plus a window
 * of context each side, read from the same index anchoring uses, so block
 * boundaries count as a space on both sides. Undefined when the selection
 * can't be anchored (nothing visible selected).
 */
export function selectorFromSelection(
  selection: Selection,
): QuoteSelector | undefined {
  if (selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  if (range.collapsed) return undefined;

  const index = buildTextIndex();
  const { start, end } = rangeInIndex(index, range);
  // Paragraph selections carry the surrounding line breaks and indentation
  const exact = index.text.slice(start, end).trim();
  if (!exact) return undefined;

  const prefix = index.text
    .slice(0, start)
    .trimEnd()
    .slice(-CONTEXT_LENGTH)
    .trimStart();
  const suffix = index.text
    .slice(end)
    .trimStart()
    .slice(0, CONTEXT_LENGTH)
    .trimEnd();

  return {
    exact,
    prefix: prefix || undefined,
    suffix: suffix || undefined,
  };
}

/** Context captured on each side of a selection, in characters. */
const CONTEXT_CHARS = 32;

/** Text nodes whose contents shouldn't leak into quote context. */
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

export interface QuoteSelector {
  exact: string;
  prefix?: string;
  suffix?: string;
}

/**
 * Builds a TextQuoteSelector for a selection: the exact quote plus a window
 * of context on each side, all addressed in one coordinate space (the page's
 * concatenated text nodes) so quote and context stay consistent. Returns
 * undefined when the selection can't be anchored (no visible quote).
 *
 * Boundaries are found by clipping each text node to the range rather than
 * matching the range's containers, because selecting a whole paragraph
 * (triple-click) anchors on elements — typically ending at offset 0 of the
 * next block — not on text nodes.
 */
export function selectorFromSelection(
  selection: Selection,
): QuoteSelector | undefined {
  if (selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);

  const walker = document.createTreeWalker(
    document.body ?? document.documentElement,
    NodeFilter.SHOW_TEXT,
  );
  let text = "";
  let start = -1;
  let end = -1;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (parent && SKIPPED_TAGS.has(parent.tagName)) continue;
    if (range.intersectsNode(textNode)) {
      const from = textNode === range.startContainer ? range.startOffset : 0;
      const to =
        textNode === range.endContainer ? range.endOffset : textNode.length;
      if (to > from) {
        if (start < 0) start = text.length + from;
        end = text.length + to;
      }
    }
    text += textNode.data;
  }
  if (start < 0 || end <= start) return undefined;

  // Paragraph selections carry the surrounding line breaks and indentation
  while (start < end && /\s/.test(text.charAt(start))) start++;
  while (end > start && /\s/.test(text.charAt(end - 1))) end--;
  if (end <= start) return undefined; // whitespace-only — nothing to anchor

  return {
    exact: text.slice(start, end),
    prefix:
      start > 0
        ? text.slice(Math.max(0, start - CONTEXT_CHARS), start)
        : undefined,
    suffix: text.slice(end, end + CONTEXT_CHARS) || undefined,
  };
}

/** True when the selection is inside a form field or other editor. */
export function isEditableSelection(selection: Selection): boolean {
  const node = selection.anchorNode;
  if (!node) return false;
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  return !!element?.closest("input, textarea, [contenteditable]");
}

/** A range's box in document coordinates, or undefined when not rendered. */
export function documentRect(range: Range):
  | { top: number; left: number; width: number; height: number }
  | undefined {
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return undefined;
  return {
    top: rect.top + window.scrollY,
    left: rect.left + window.scrollX,
    width: rect.width,
    height: rect.height,
  };
}

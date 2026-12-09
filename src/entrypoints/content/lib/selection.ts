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

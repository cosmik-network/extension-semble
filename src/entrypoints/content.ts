import { browser } from "wxt/browser";
import {
  ADD_ANNOTATION_MESSAGE,
  type AddAnnotationMessage,
} from "../lib/annotationFlow";

/**
 * The page half of the annotation flow: highlight a passage and an
 * "Annotate" pill appears under it; clicking it asks the background script
 * to save the annotation (the background owns the API key and notifications,
 * and replies `{ ok }` so the pill can show its transient state).
 */

/** Context captured on each side of a selection, in characters. */
const CONTEXT_CHARS = 32;
/** How long the saved/failed state stays on the pill before it hides. */
const RESULT_DELAY_MS = 1400;
/** Vertical slack for the pill when positioning it below a selection. */
const PILL_HEIGHT = 30;

/** Text nodes whose contents shouldn't leak into quote context. */
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

type PillState = "idle" | "saving" | "saved" | "failed";

/**
 * Builds a TextQuoteSelector for a selection: the exact quote plus a window
 * of context on each side, all addressed in one coordinate space (the page's
 * concatenated text nodes) so quote and context stay consistent. Returns
 * undefined when the selection can't be anchored (no quote, or boundaries
 * outside the walked text).
 */
function selectorFromSelection(selection: Selection): {
  exact: string;
  prefix?: string;
  suffix?: string;
} | undefined {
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
    const parent = (node as Text).parentElement;
    if (parent && SKIPPED_TAGS.has(parent.tagName)) continue;
    if (node === range.startContainer) start = text.length + range.startOffset;
    if (node === range.endContainer) end = text.length + range.endOffset;
    text += (node as Text).data;
  }
  if (start < 0 || end < 0 || end <= start) return undefined;

  const exact = text.slice(start, end);
  if (!exact.trim()) return undefined; // whitespace-only — nothing to anchor
  return {
    exact,
    prefix:
      start > 0
        ? text.slice(Math.max(0, start - CONTEXT_CHARS), start)
        : undefined,
    suffix: text.slice(end, end + CONTEXT_CHARS) || undefined,
  };
}

/** True when the selection is inside a form field or other editor. */
function isEditableSelection(selection: Selection): boolean {
  const node = selection.anchorNode;
  if (!node) return false;
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  return !!element?.closest("input, textarea, [contenteditable]");
}

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  main() {
    /** Selector built from the current selection, while the pill is shown. */
    let pending: { exact: string; prefix?: string; suffix?: string } | undefined;
    let host: HTMLDivElement | undefined;
    let button: HTMLButtonElement | undefined;
    let label: HTMLSpanElement | undefined;
    let state: PillState = "idle";
    let hideTimer: number | undefined;

    /** Creates the (reused) shadow-DOM pill, hidden until positioned. */
    function ensurePill(): void {
      if (host) return;
      host = document.createElement("div");
      host.style.cssText = "position:fixed;z-index:2147483647;display:none";
      const shadow = host.attachShadow({ mode: "closed" });
      shadow.innerHTML = `
        <style>
          button {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 6px 12px; border: none; border-radius: 999px;
            background: #18181b; color: #fafafa;
            font: 500 13px/1.2 system-ui, -apple-system, sans-serif;
            cursor: pointer; white-space: nowrap;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
          }
          button:hover:not(:disabled) { background: #27272a; }
          button:disabled { cursor: default; }
          button.saved { background: #16a34a; }
          button.failed { background: #dc2626; }
          svg { flex-shrink: 0; }
        </style>
        <button type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2" stroke-linecap="round"
               stroke-linejoin="round">
            <path d="m9 11-6 6v3h9l3-3"/>
            <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>
          </svg>
          <span></span>
        </button>`;
      button = shadow.querySelector("button")!;
      label = shadow.querySelector("span")!;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        void annotate();
      });
      document.documentElement.appendChild(host);
    }

    function setState(next: PillState): void {
      state = next;
      if (!button || !label) return;
      button.className = next === "saved" || next === "failed" ? next : "";
      button.disabled = next !== "idle";
      label.textContent =
        next === "idle"
          ? "Annotate"
          : next === "saving"
            ? "Saving…"
            : next === "saved"
              ? "Annotated"
              : "Failed";
    }

    function hide(): void {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      pending = undefined;
      if (host) host.style.display = "none";
    }

    /** Shows (or repositions) the pill for the current selection, if any. */
    function showForSelection(): void {
      const selection = document.getSelection();
      const selector =
        selection && !selection.isCollapsed && !isEditableSelection(selection)
          ? selectorFromSelection(selection)
          : undefined;
      // A zero rect means the selection isn't rendered (hidden element).
      const rect =
        selector && selection
          ? selection.getRangeAt(0).getBoundingClientRect()
          : undefined;
      if (!selector || !rect || (rect.width === 0 && rect.height === 0)) {
        hide();
        return;
      }

      ensurePill();
      pending = selector;
      setState("idle");
      host!.style.display = "block";
      // Below the selection, or above it when that would run off the viewport
      // (measured after displaying, so offsetWidth is real).
      const below = rect.bottom + 6 + PILL_HEIGHT > window.innerHeight;
      host!.style.top = `${below ? rect.top - PILL_HEIGHT - 6 : rect.bottom + 6}px`;
      host!.style.left = `${Math.min(
        Math.max(rect.left, 8),
        window.innerWidth - host!.offsetWidth - 8,
      )}px`;
    }

    async function annotate(): Promise<void> {
      if (!pending || state !== "idle") return;
      const selector = pending;
      setState("saving");
      const message: AddAnnotationMessage = {
        type: ADD_ANNOTATION_MESSAGE,
        url: location.href,
        ...selector,
      };
      let ok = false;
      try {
        const response = (await browser.runtime.sendMessage(message)) as
          | { ok?: boolean }
          | undefined;
        ok = !!response?.ok;
      } catch (err) {
        // Background unreachable — surfaces as the pill's failed state; the
        // background's notification copy covers API-level failures.
        console.warn("[semble] annotate message failed", err);
      }
      setState(ok ? "saved" : "failed");
      if (ok) document.getSelection()?.removeAllRanges();
      hideTimer = window.setTimeout(hide, RESULT_DELAY_MS);
    }

    // Selections finish on mouseup / shift-arrow keyup — evaluate then, not
    // on selectionchange, which also fires mid-drag.
    document.addEventListener("mouseup", (event) => {
      if (host && event.composedPath().includes(host)) return;
      showForSelection();
    });
    document.addEventListener("keyup", (event) => {
      if (event.shiftKey) showForSelection();
    });

    // A collapsed selection (clicked into empty space, re-editing) hides.
    document.addEventListener("selectionchange", () => {
      if (document.getSelection()?.isCollapsed) hide();
    });

    // A press outside the pill dismisses it (a following mouseup re-shows
    // for a fresh selection); presses inside are the button's own clicks.
    document.addEventListener(
      "mousedown",
      (event) => {
        if (host && event.composedPath().includes(host)) return;
        hide();
      },
      true,
    );

    // Fixed positioning goes stale on any scroll (the page's or an inner
    // element's) — dismiss rather than misplace; re-selecting re-shows.
    window.addEventListener("scroll", hide, true);
  },
});

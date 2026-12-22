import type { QueryClient } from "@tanstack/react-query";
import { browser } from "wxt/browser";
import { ANNOTATIONS_CHANGED_MESSAGE } from "./annotationFlow";
import { queryKeys } from "./queries/queryKeys";

/**
 * Refetches annotation (and page) data when another context reports a
 * change, so an open side panel, popup or page doesn't show stale passages,
 * strokes, counts or notes. Call once per extension page or content script.
 * Returns the unsubscribe.
 */
export function listenForAnnotationChanges(
  queryClient: QueryClient,
): () => void {
  const listener = (message: unknown) => {
    if ((message as { type?: string })?.type !== ANNOTATIONS_CHANGED_MESSAGE) {
      return;
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.annotations.all });
    // The "also save this page" checkbox may have saved the page itself.
    void queryClient.invalidateQueries({ queryKey: queryKeys.urlState.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.urlStats.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.savers.all });
    // Your recent cards, listed when connecting, include annotations.
    void queryClient.invalidateQueries({ queryKey: queryKeys.search.all });
  };
  browser.runtime.onMessage.addListener(listener);
  return () => browser.runtime.onMessage.removeListener(listener);
}

/**
 * Reports each change made here to the other contexts: runtime messages reach
 * the popup, side panel and background, and the background passes them on to
 * pages. Any successful mutation counts, since most touch a page's cards.
 * Returns the unsubscribe.
 */
export function announceAnnotationChanges(
  queryClient: QueryClient,
): () => void {
  return queryClient.getMutationCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success") {
      void browser.runtime
        .sendMessage({ type: ANNOTATIONS_CHANGED_MESSAGE })
        .catch(() => {
          // Nothing listening
        });
    }
  });
}

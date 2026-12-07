import type { QueryClient } from "@tanstack/react-query";
import { browser } from "wxt/browser";
import { ANNOTATIONS_CHANGED_MESSAGE } from "./annotationFlow";
import { queryKeys } from "./queries/queryKeys";

/**
 * Refetches annotation (and page) data when the background reports an
 * in-page annotation change, so an open side panel or popup doesn't show
 * stale passages, counts or notes. Call once per extension page.
 */
export function listenForAnnotationChanges(queryClient: QueryClient): void {
  browser.runtime.onMessage.addListener((message) => {
    if (message?.type !== ANNOTATIONS_CHANGED_MESSAGE) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.annotations.all });
    // The "also save this page" checkbox may have saved the page itself.
    void queryClient.invalidateQueries({ queryKey: queryKeys.urlState.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.urlStats.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.savers.all });
  });
}

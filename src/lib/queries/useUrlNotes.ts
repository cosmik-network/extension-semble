import { useInfiniteQuery } from "@tanstack/react-query";
import { listNotesForUrl } from "../notes";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const URL_NOTES_PAGE_SIZE = 20;

/**
 * Infinite list of everyone's notes on a URL, one page per
 * {@link URL_NOTES_PAGE_SIZE}. Pass `enabled: false` to defer fetching until
 * the notes drawer is opened.
 */
export function useUrlNotes(url: string, options?: { enabled?: boolean }) {
  return useInfiniteQuery({
    queryKey: queryKeys.notes.byUrl(url),
    queryFn: ({ pageParam }) =>
      listNotesForUrl(url, pageParam, URL_NOTES_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && hasApiKey() && (options?.enabled ?? true),
  });
}

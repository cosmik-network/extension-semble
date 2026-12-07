import { useInfiniteQuery } from "@tanstack/react-query";
import { listNotesForAnnotation } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATION_NOTES_PAGE_SIZE = 20;

/**
 * Infinite list of notes on a passage (url + exact quote), across all users,
 * one page per {@link ANNOTATION_NOTES_PAGE_SIZE}. Pass `enabled: false` to
 * defer fetching until the notes view is opened.
 */
export function useNotesForAnnotation(
  url: string,
  exact: string,
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.notes(url, exact),
    queryFn: ({ pageParam }) =>
      listNotesForAnnotation(url, exact, pageParam, ANNOTATION_NOTES_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!exact && !!getApiKey() && (options?.enabled ?? true),
  });
}

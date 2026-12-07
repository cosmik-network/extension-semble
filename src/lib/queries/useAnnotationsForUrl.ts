import { useInfiniteQuery } from "@tanstack/react-query";
import { listAnnotationsForUrl } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATIONS_PAGE_SIZE = 20;

/**
 * Infinite list of annotated passages on a URL — one entry per unique
 * passage, not per card — one page per {@link ANNOTATIONS_PAGE_SIZE}. Pass
 * `enabled: false` to defer fetching until the Annotations tab is active.
 */
export function useAnnotationsForUrl(
  url: string,
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.forUrl(url),
    queryFn: ({ pageParam }) =>
      listAnnotationsForUrl(url, pageParam, ANNOTATIONS_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!getApiKey() && (options?.enabled ?? true),
  });
}

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  listAnnotationsForUrl,
  type AnnotationSortField,
  type SortOrder,
} from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATIONS_PAGE_SIZE = 20;

/**
 * Infinite list of annotated passages on a URL — one entry per unique
 * passage, not per card — one page per {@link ANNOTATIONS_PAGE_SIZE}, sorted
 * by `sortBy` in `sortOrder` (default: newest first). Pass `enabled: false`
 * to defer fetching until the Annotations tab is active.
 */
export function useAnnotationsForUrl(
  url: string,
  options?: {
    enabled?: boolean;
    sortBy?: AnnotationSortField;
    sortOrder?: SortOrder;
  },
) {
  const sortBy = options?.sortBy ?? "createdAt";
  const sortOrder = options?.sortOrder ?? "desc";
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.forUrl(url, { sortBy, sortOrder }),
    queryFn: ({ pageParam }) =>
      listAnnotationsForUrl(
        url,
        pageParam,
        ANNOTATIONS_PAGE_SIZE,
        sortBy,
        sortOrder,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!getApiKey() && (options?.enabled ?? true),
  });
}

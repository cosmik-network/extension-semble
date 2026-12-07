import { useInfiniteQuery } from "@tanstack/react-query";
import { listCollectionsForAnnotation } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATION_COLLECTIONS_PAGE_SIZE = 20;

/**
 * Infinite list of collections (across all users) containing a passage
 * (url + exact quote), most recently added first, one page per
 * {@link ANNOTATION_COLLECTIONS_PAGE_SIZE}. The annotation analog of
 * {@link useUrlCollections}.
 */
export function useAnnotationCollections(
  url: string,
  exact: string,
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.collections(url, exact),
    queryFn: ({ pageParam }) =>
      listCollectionsForAnnotation(
        url,
        exact,
        pageParam,
        ANNOTATION_COLLECTIONS_PAGE_SIZE,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!exact && !!getApiKey() && (options?.enabled ?? true),
  });
}

import { useInfiniteQuery } from "@tanstack/react-query";
import { listSaversForAnnotation } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATION_SAVERS_PAGE_SIZE = 20;

/**
 * Infinite list of users who have saved a passage (url + exact quote), with
 * each card's note, one page per {@link ANNOTATION_SAVERS_PAGE_SIZE}. The
 * annotation analog of {@link useUrlSavers}.
 */
export function useAnnotationSavers(
  url: string,
  exact: string,
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.savers(url, exact),
    queryFn: ({ pageParam }) =>
      listSaversForAnnotation(url, exact, pageParam, ANNOTATION_SAVERS_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!exact && !!getApiKey() && (options?.enabled ?? true),
  });
}

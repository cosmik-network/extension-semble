import { useInfiniteQuery } from "@tanstack/react-query";
import {
  listConnectionsForAnnotation,
  type AnnotationConnectionDirection,
} from "../annotations";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const ANNOTATION_CONNECTIONS_PAGE_SIZE = 20;

/**
 * Infinite list of connections where the passage (url + exact quote) is an
 * endpoint — the annotation is always the source, so `target` is the far end
 * (a URL or another passage) — one page per
 * {@link ANNOTATION_CONNECTIONS_PAGE_SIZE}. Pass `enabled: false` to defer
 * fetching until the Connections tab is active.
 */
export function useAnnotationConnections(
  url: string,
  exact: string,
  options?: { direction?: AnnotationConnectionDirection; enabled?: boolean },
) {
  const direction = options?.direction ?? "both";
  return useInfiniteQuery({
    queryKey: queryKeys.annotations.connections(url, exact, direction),
    queryFn: ({ pageParam }) =>
      listConnectionsForAnnotation(
        url,
        exact,
        pageParam,
        ANNOTATION_CONNECTIONS_PAGE_SIZE,
        { direction },
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!url && !!exact && hasApiKey() && (options?.enabled ?? true),
  });
}

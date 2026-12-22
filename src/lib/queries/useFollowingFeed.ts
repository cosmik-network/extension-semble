import { useInfiniteQuery } from "@tanstack/react-query";
import { listFollowingFeed } from "../feed";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const FEED_PAGE_SIZE = 20;

/**
 * Infinite feed of activity from people and collections you follow. Pass
 * `enabled: false` to defer fetching until its tab is active.
 */
export function useFollowingFeed(options?: { enabled?: boolean }) {
  return useInfiniteQuery({
    queryKey: queryKeys.feed.following,
    queryFn: ({ pageParam }) => listFollowingFeed(pageParam, FEED_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: hasApiKey() && (options?.enabled ?? true),
  });
}

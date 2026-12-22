import { useInfiniteQuery } from "@tanstack/react-query";
import { listNotifications } from "../notifications";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

export const NOTIFICATIONS_PAGE_SIZE = 20;

/** Infinite list of the signed-in user's notifications, newest first. */
export function useNotifications(options?: { enabled?: boolean }) {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.list,
    queryFn: ({ pageParam }) =>
      listNotifications(pageParam, NOTIFICATIONS_PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: hasApiKey() && (options?.enabled ?? true),
    // The side panel stays open, so each visit asks what's new
    refetchOnMount: "always",
  });
}

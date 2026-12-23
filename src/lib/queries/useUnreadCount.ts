import { useQuery } from "@tanstack/react-query";
import { getUnreadCount } from "../notifications";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

const POLL_MS = 60 * 1000;

/**
 * How many notifications are unread. Fetched on open; `poll` keeps asking
 * while the page is visible, for the side panel, which stays open.
 */
export function useUnreadCount(options?: { poll?: boolean }) {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: getUnreadCount,
    enabled: hasApiKey(),
    refetchInterval: options?.poll ? POLL_MS : false,
  });
}

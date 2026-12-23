import {
  type InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  markNotificationsRead,
  type NotificationsPage,
} from "../notifications";
import { queryKeys } from "../queries/queryKeys";

/**
 * Marks the given notifications as read, in the cached list too, so they
 * aren't taken for new when it's next opened.
 */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: (_result, ids) => {
      const queryKey = queryKeys.notifications.list;
      const read = new Set(ids);
      queryClient.setQueryData<InfiniteData<NotificationsPage>>(
        queryKey,
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              notifications: page.notifications.map((item) =>
                read.has(item.id) ? { ...item, isRead: true } : item,
              ),
            })),
          },
        // As old as it was: this isn't a refetch, which may still be due
        { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
      );
      return queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.unreadCount,
      });
    },
  });
}

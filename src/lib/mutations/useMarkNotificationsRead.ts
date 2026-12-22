import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markNotificationsRead } from "../notifications";
import { queryKeys } from "../queries/queryKeys";

/** Marks the given notifications as read. The list keeps its "New" tags. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.unreadCount,
      }),
  });
}

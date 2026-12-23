import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markAllNotificationsRead } from "../notifications";
import { queryKeys } from "../queries/queryKeys";

/** Marks every notification as read, including pages not loaded yet. */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
  });
}

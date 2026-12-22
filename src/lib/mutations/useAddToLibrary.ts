import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addToLibrary } from "../library";
import { requestBadgeRefresh } from "../badge";
import { queryKeys } from "../queries/queryKeys";

/**
 * First-time save of a URL (with optional note and collections). Resolves to
 * the new card id once the URL's state has been refetched.
 */
export function useAddToLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addToLibrary,
    onSuccess: (_cardId, variables) => {
      requestBadgeRefresh();
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.urlState.byUrl(variables.url),
        }),
        // Save/collection counts changed.
        queryClient.invalidateQueries({
          queryKey: queryKeys.urlStats.byUrl(variables.url),
        }),
        // The current user now appears among the URL's savers.
        queryClient.invalidateQueries({
          queryKey: queryKeys.savers.byUrl(variables.url),
        }),
        // A note may have been added, changed or removed.
        queryClient.invalidateQueries({ queryKey: queryKeys.notes.byUrl(variables.url) }),
        // Card counts changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.all }),
        // Other lists' "Saved" badges may now apply to this URL.
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.similarUrls.all }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.notifications.list,
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.feed.following }),
      ]);
    },
  });
}

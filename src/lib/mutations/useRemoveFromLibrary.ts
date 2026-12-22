import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeFromLibrary } from "../library";
import { requestBadgeRefresh } from "../badge";
import { queryKeys } from "../queries/queryKeys";

/** Removes a card from the user's library. */
export function useRemoveFromLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeFromLibrary,
    onSuccess: () => {
      requestBadgeRefresh();
      // The rest refresh on their own: waiting for every page of every list
      // would hold the form open long after the save
      void Promise.all([
        // Save/collection counts changed (only the card id is known here).
        queryClient.invalidateQueries({ queryKey: queryKeys.urlStats.all }),
        // The current user no longer appears among the URL's savers.
        queryClient.invalidateQueries({ queryKey: queryKeys.savers.all }),
        // A note may have been added, changed or removed.
        queryClient.invalidateQueries({ queryKey: queryKeys.notes.all }),
        // Card counts changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.all }),
        // The card may have been an annotation (its passage's counts changed).
        queryClient.invalidateQueries({ queryKey: queryKeys.annotations.all }),
        // Other lists' "Saved" badges no longer apply to this URL.
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.similarUrls.all }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.notifications.list,
        }),
      ]);
      return queryClient.invalidateQueries({ queryKey: queryKeys.urlState.all });
    },
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCard } from "../library";
import { requestBadgeRefresh } from "../badge";
import { queryKeys } from "../queries/queryKeys";

/** Updates an already-saved card: its note and/or collection membership. */
export function useUpdateCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCard,
    onSuccess: () => {
      requestBadgeRefresh();
      // The rest refresh on their own: waiting for every page of every list
      // would hold the form open long after the save
      void Promise.all([
        // Collection membership changes the URL's collection count.
        queryClient.invalidateQueries({ queryKey: queryKeys.urlStats.all }),
        // A note may have been added, changed or removed.
        queryClient.invalidateQueries({ queryKey: queryKeys.notes.all }),
        // Card counts changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.all }),
        // Note/collection changes are reflected in search results.
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
      ]);
      return queryClient.invalidateQueries({ queryKey: queryKeys.urlState.all });
    },
  });
}

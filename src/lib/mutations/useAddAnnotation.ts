import { hashKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { addAnnotation, passageQuote } from "../annotations";
import { requestBadgeRefresh } from "../badge";
import { queryKeys } from "../queries/queryKeys";

/**
 * Saves a passage annotation (with optional note and collections). The page
 * itself isn't saved, but its stats and savers count annotations, so the
 * URL-scoped caches refresh alongside the annotation ones.
 */
export function useAddAnnotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAnnotation,
    onSuccess: (_added, variables) => {
      requestBadgeRefresh();
      const statusKey = queryKeys.annotations.libraryStatus(
        variables.url,
        passageQuote(variables),
      );
      // The rest refresh on their own: waiting for every page of every list
      // would hold the form open long after the save
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.annotations.all,
          // Below, once
          predicate: (query) => query.queryHash !== hashKey(statusKey),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.urlState.byUrl(variables.url),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.urlStats.byUrl(variables.url),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.savers.byUrl(variables.url),
        }),
        // Collection counts changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
      ]);
      // Waited for, so a form opened next knows the passage is saved
      return queryClient.invalidateQueries({ queryKey: statusKey });
    },
  });
}

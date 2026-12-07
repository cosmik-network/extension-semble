import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addAnnotation } from "../annotations";
import { requestBadgeRefresh } from "../badge";
import { queryKeys } from "../queries/queryKeys";

/**
 * Saves a passage annotation (with optional note and collections). The
 * endpoint also saves the source URL to the library when it isn't already
 * there, so the URL-scoped caches refresh alongside the annotation ones.
 */
export function useAddAnnotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAnnotation,
    onSuccess: (_added, variables) => {
      requestBadgeRefresh();
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.annotations.all,
        }),
        // The source URL may have just entered the library.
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
    },
  });
}

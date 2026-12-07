import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateAnnotationAssociations } from "../annotations";
import { queryKeys } from "../queries/queryKeys";

/**
 * Updates a saved annotation card: its note (blank clears) and/or collection
 * membership. Only annotation- and collection-scoped caches change — the
 * source URL's own saved state is unaffected.
 */
export function useUpdateAnnotationAssociations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAnnotationAssociations,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.annotations.all,
        }),
        // Collection membership counts changed.
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.all }),
      ]),
  });
}

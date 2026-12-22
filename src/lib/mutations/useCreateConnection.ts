import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createConnection } from "../connections";
import { queryKeys } from "../queries/queryKeys";

/**
 * Creates a typed connection. Between two URLs, one end is always the
 * current page (whichever, after a direction swap), so invalidating both ends
 * keeps the visible connections list fresh either way. With an annotation at
 * either end, its passage's connections and counts refresh instead.
 */
export function useCreateConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createConnection,
    onSuccess: (_connectionId, variables) => {
      const urls =
        "source" in variables
          ? [variables.source, variables.target].flatMap((end) =>
              end.type === "URL" ? [end.value] : [],
            )
          : [variables.sourceUrl, variables.targetUrl];
      // Not waited for: refetching every page of every list would hold the
      // form open long after the save
      void Promise.all([
        // Page cards show their connection count, wherever they're listed
        ...[
          queryKeys.search.all,
          queryKeys.similarUrls.all,
          queryKeys.notifications.list,
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        ...urls.flatMap((url) => [
          queryClient.invalidateQueries({
            queryKey: queryKeys.connections.byUrl(url),
          }),
          // Connection counts changed on both ends.
          queryClient.invalidateQueries({
            queryKey: queryKeys.urlStats.byUrl(url),
          }),
        ]),
        ...("source" in variables
          ? [
              // Passage connection counts and "connected" states changed.
              queryClient.invalidateQueries({
                queryKey: queryKeys.annotations.all,
              }),
            ]
          : []),
      ]);
    },
  });
}

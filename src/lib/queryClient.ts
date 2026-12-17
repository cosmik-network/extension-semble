import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isAuthError, isScopeMissingError } from "./errors";
import { noteScopeMissingError } from "./scopeMissing";

/**
 * Any query or mutation failing with PDS_SCOPE_MISSING surfaces the reconnect
 * notice (mirrors the webapp's global auth error handler).
 */
function handleCacheError(error: unknown): void {
  void noteScopeMissingError(error);
}

/**
 * Shared TanStack Query client. Hooks live in `lib/queries` (reads) and
 * `lib/mutations` (writes); mutations invalidate the relevant query keys to
 * trigger revalidation.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleCacheError }),
  mutationCache: new MutationCache({ onError: handleCacheError }),
  defaultOptions: {
    queries: {
      // The popup is short-lived — once fetched, data is fresh for the
      // lifetime of a typical popup session.
      staleTime: 60 * 1000,
      // A 401/403 is authoritative — retrying can't change the answer, so the
      // notice (or the rejected-key error state) shows on first failure.
      // Mutations never retry by default.
      retry: (failureCount, error) =>
        failureCount < 1 && !isAuthError(error) && !isScopeMissingError(error),
    },
  },
});

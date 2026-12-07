import { useQuery } from "@tanstack/react-query";
import { getAnnotation } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

/**
 * Resolves an annotation by its stable passage cid, or by url + exact.
 * `data.annotation` is undefined when nothing matches. Disabled until one of
 * the two identities is known.
 */
export function useAnnotation(
  input: { cid?: string; url?: string; exact?: string },
  options?: { enabled?: boolean },
) {
  const hasCid = !!input.cid;
  const hasPassage = !!input.url && !!input.exact;
  return useQuery({
    queryKey: queryKeys.annotations.lookup(
      input.cid ?? null,
      hasPassage ? input.url! : null,
      hasPassage ? input.exact! : null,
    ),
    queryFn: () => getAnnotation(input),
    enabled:
      (hasCid || hasPassage) &&
      !!getApiKey() &&
      (options?.enabled ?? true),
  });
}

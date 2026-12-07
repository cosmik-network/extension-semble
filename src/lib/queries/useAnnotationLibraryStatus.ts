import { useQuery } from "@tanstack/react-query";
import { getAnnotationLibraryStatus } from "../annotations";
import { getApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

/**
 * Saved/unsaved state for a passage (url + exact quote): the viewer's own
 * card, its collections, and whether they've connected it. The annotation
 * analog of {@link useUrlState}. Disabled until a passage is selected.
 */
export function useAnnotationLibraryStatus(
  url: string,
  exact: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.annotations.libraryStatus(url, exact),
    queryFn: () => getAnnotationLibraryStatus(url, exact),
    enabled:
      !!url && !!exact && !!getApiKey() && (options?.enabled ?? true),
  });
}

import { useQuery } from "@tanstack/react-query";
import { listAllAnnotationsForUrl } from "../annotations";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

/**
 * Every annotated passage on a URL, unpaged, for drawing them on the page.
 * Pass `authorId` for just that author's passages (their card on each is the
 * only one listed).
 */
export function usePageAnnotations(
  url: string,
  options?: { authorId?: string; enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.annotations.allForUrl(url, options?.authorId),
    queryFn: () =>
      listAllAnnotationsForUrl(
        url,
        options?.authorId ? [options.authorId] : undefined,
      ),
    enabled: !!url && hasApiKey() && (options?.enabled ?? true),
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { getAnnotationLibraryStatus, passageQuote } from "../annotations";
import type { PassageTarget } from "../connectionTargets";
import { queryKeys } from "../queries/queryKeys";
import { useAddAnnotation } from "./useAddAnnotation";

/**
 * Finds your own card on a passage, saving one if you have none. Passages
 * connect by that card, so this runs before connecting one.
 */
export function useResolvePassageCard() {
  const queryClient = useQueryClient();
  const addAnnotation = useAddAnnotation();
  // Cards saved here, so a retry after a failed connection reuses them
  const saved = useRef(new Map<string, string>());
  return useMutation({
    mutationFn: async (passage: PassageTarget): Promise<string> => {
      if (passage.cardId) return passage.cardId;
      const exact = passageQuote(passage);
      const key = JSON.stringify([passage.url, exact]);
      const savedId = saved.current.get(key);
      if (savedId) return savedId;
      // Asked fresh: a stale "no card" would save a second one
      const status = await queryClient.fetchQuery({
        queryKey: queryKeys.annotations.libraryStatus(passage.url, exact),
        queryFn: () => getAnnotationLibraryStatus(passage.url, exact),
        staleTime: 0,
      });
      if (status.card) return status.card.id;
      const added = await addAnnotation.mutateAsync({
        url: passage.url,
        selectors: passage.selectors,
      });
      saved.current.set(key, added.annotationCardId);
      return added.annotationCardId;
    },
  });
}

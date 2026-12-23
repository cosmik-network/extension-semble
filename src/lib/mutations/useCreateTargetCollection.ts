import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import {
  getTargetCollection,
  type CollectionResult,
} from "../connectionTargets";
import { createCollection, type CollectionAccessType } from "../library";
import { queryKeys } from "../queries/queryKeys";

/** Creates a collection to connect to. Resolves to it, with its page. */
export function useCreateTargetCollection() {
  const queryClient = useQueryClient();
  // Ones created whose page then couldn't be looked up, by name, so a retry
  // only looks again instead of creating another
  const created = useRef(new Map<string, string>());
  return useMutation({
    mutationFn: async (input: {
      name: string;
      accessType?: CollectionAccessType;
    }): Promise<CollectionResult> => {
      const id =
        created.current.get(input.name) ?? (await createCollection(input));
      created.current.set(input.name, id);
      const collection = await getTargetCollection(id);
      created.current.delete(input.name);
      return collection;
    },
    // Settled, not success: it can exist even when looking it up failed
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.collections.all,
      });
    },
  });
}

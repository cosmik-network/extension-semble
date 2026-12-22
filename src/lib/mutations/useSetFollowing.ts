import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setFollowing } from "../follows";
import { queryKeys } from "../queries/queryKeys";

/** Follows or unfollows a user. Shows at once, and rolls back on failure. */
export function useSetFollowing(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.isFollowing(userId);
  return useMutation({
    mutationFn: (next: boolean) => setFollowing(userId, next),
    onMutate: async (next) => {
      // A read already in flight would overwrite this with the old state
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<boolean | null>(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (_error, _next, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
    },
    onSuccess: () => {
      // Their activity joins or leaves the feed
      void queryClient.invalidateQueries({
        queryKey: queryKeys.feed.following,
      });
    },
  });
}

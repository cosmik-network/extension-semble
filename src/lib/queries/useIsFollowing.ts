import { useQuery } from "@tanstack/react-query";
import { getIsFollowing } from "../follows";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

/**
 * Whether you follow a user, shared by every button for them. Pass `initial`
 * when a list already says so, which saves the request.
 */
export function useIsFollowing(
  userId: string,
  options?: { initial?: boolean; enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.isFollowing(userId),
    queryFn: () => getIsFollowing(userId),
    initialData: options?.initial,
    enabled: hasApiKey() && (options?.enabled ?? true),
    staleTime: 10 * 60 * 1000,
  });
}

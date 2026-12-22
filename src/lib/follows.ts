import { getClient, unwrap } from "./semble";

/**
 * Whether you follow a user: `null` when the server doesn't say, so there's
 * nothing to offer. `userId` is their DID.
 */
export async function getIsFollowing(userId: string): Promise<boolean | null> {
  const body = await unwrap(
    getClient().users.userProfile({ query: { identifier: userId } }),
  );
  return body.isFollowing ?? null;
}

export async function setFollowing(
  userId: string,
  isFollowing: boolean,
): Promise<void> {
  const graph = getClient().graph;
  const body = { targetId: userId, targetType: "USER" as const };
  if (isFollowing) await unwrap(graph.followTarget({ body }));
  else await unwrap(graph.unfollowTarget({ body }));
}

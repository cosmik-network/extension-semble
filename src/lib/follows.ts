import { getMyProfile } from "./library";
import { getClient, unwrap } from "./semble";

/** Bounds the fallback's requests: 100 people a page. */
const MAX_FOLLOWING_PAGES = 10;

/**
 * Whether you follow a user (`userId` is their DID). Their profile says so,
 * except where the server leaves it out: when its lookup failed, or on a
 * local API with mock persistence. Then your own following list answers.
 */
export async function getIsFollowing(userId: string): Promise<boolean> {
  const profile = await unwrap(
    getClient().users.userProfile({ query: { identifier: userId } }),
  );
  return profile.isFollowing ?? isInMyFollowing(userId);
}

async function isInMyFollowing(userId: string): Promise<boolean> {
  const { id } = await getMyProfile();
  for (let page = 1; page <= MAX_FOLLOWING_PAGES; page++) {
    const body = await unwrap(
      getClient().graph.followingUsers({
        query: { identifier: id, page, limit: 100 },
      }),
    );
    if (body.users.some((user) => user.id === userId)) return true;
    if (!body.pagination.hasMore) break;
  }
  return false;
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

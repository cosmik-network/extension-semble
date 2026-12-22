import { getClient, unwrap } from "./semble";

/** Whether an account labels itself as a bot; others' labels don't count. */
export function isBotAccount(user: {
  id: string;
  labels?: { val: string; src: string }[];
}): boolean {
  return !!user.labels?.some(
    (label) => label.val === "bot" && label.src === user.id,
  );
}

export interface UrlSaver {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  /** Their bio. */
  description?: string;
  /** Whether they follow the current user. */
  followsYou: boolean;
  /** Whether they label their own account as a bot. */
  isBot: boolean;
  savedAt: string;
}

export interface SaversPage {
  savers: UrlSaver[];
  page: number;
  hasMore: boolean;
}

/**
 * Lists the users who have saved the given URL to their library, newest
 * first. Pages are 1-based.
 */
export async function listSaversForUrl(
  url: string,
  page = 1,
  limit = 20,
): Promise<SaversPage> {
  const body = await unwrap(
    getClient().cards.librariesForUrl({
      query: { url, page, limit, sortBy: "createdAt", sortOrder: "desc" },
    }),
  );
  return {
    savers: body.libraries.map((item) => ({
      id: item.user.id,
      name: item.user.name,
      handle: item.user.handle,
      avatarUrl: item.user.avatarUrl,
      description: item.user.description,
      followsYou: item.user.followsYou ?? false,
      isBot: isBotAccount(item.user),
      savedAt: item.card.createdAt,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

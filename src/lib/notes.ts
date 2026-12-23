import { getClient, unwrap } from "./semble";

export interface UrlNote {
  id: string;
  text: string;
  author: { id: string; name: string; handle: string; avatarUrl?: string };
  createdAt: string;
}

export interface UrlNotesPage {
  notes: UrlNote[];
  page: number;
  hasMore: boolean;
}

/** Everyone's notes on the given URL, newest first. Pages are 1-based. */
export async function listNotesForUrl(
  url: string,
  page = 1,
  limit = 20,
): Promise<UrlNotesPage> {
  const body = await unwrap(
    getClient().cards.noteCardsForUrl({
      query: { url, page, limit, sortBy: "createdAt", sortOrder: "desc" },
    }),
  );
  return {
    notes: body.notes.map((item) => ({
      id: item.id,
      text: item.note,
      author: {
        id: item.author.id,
        name: item.author.name,
        handle: item.author.handle,
        avatarUrl: item.author.avatarUrl,
      },
      createdAt: item.createdAt,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

import {
  cardPreview,
  connectionPreview,
  noteBy,
  toActivityCollection,
  toActivityUser,
  type Activity,
  type ActivityPreview,
  type ActivityUser,
  type CardWire,
  type CollectionWire,
  type ConnectionWire,
} from "./activity";
import { domainFromUrl } from "./activeTab";
import type { AnnotationCardWire, PaginationWire } from "./annotations";
import { xrpcGet } from "./semble";

export interface FeedPage {
  activities: Activity[];
  page: number;
  hasMore: boolean;
}

/** Every kind's fields at once; which are set depends on `activityType`. */
interface FeedItemWire {
  id: string;
  activityType: string;
  user: ActivityUser;
  createdAt: string;
  card?: CardWire;
  collections?: CollectionWire[];
  connection?: ConnectionWire;
  url?: string;
  annotations?: AnnotationCardWire[];
}

/** The sentence after the user's name; ends where collection names begin. */
function describe(item: FeedItemWire): string {
  const count = item.annotations?.length ?? 0;
  switch (item.activityType) {
    case "CARD_COLLECTED":
      return item.collections?.length ? "added to" : "added to their library";
    case "CONNECTION_CREATED":
      return "made a connection";
    case "USER_ANNOTATED_URL":
      return `annotated ${count > 1 ? `${count} passages` : "a passage"}${item.url ? ` on ${domainFromUrl(item.url)}` : ""}`;
    default:
      return item.collections?.length
        ? "was active in"
        : "did something new on Semble";
  }
}

function toActivity(item: FeedItemWire): Activity {
  const previews: ActivityPreview[] = [
    ...(item.card ? [cardPreview(item.card)] : []),
    ...(item.connection ? [connectionPreview(item.connection)] : []),
    ...(item.annotations ?? []).map((card) =>
      cardPreview({ ...card, type: "ANNOTATION" }),
    ),
  ];
  return {
    id: item.id,
    user: toActivityUser(item.user),
    createdAt: item.createdAt,
    text: describe(item),
    collections: (item.collections ?? []).map(toActivityCollection),
    note:
      item.connection?.connection.note || noteBy(item.card, item.user.id),
    previews,
  };
}

async function fetchFollowingPage(
  page: number,
  limit: number,
): Promise<FeedPage> {
  const body = await xrpcGet<{
    activities: FeedItemWire[];
    pagination: PaginationWire;
  }>("network.cosmik.feed.getFollowing", { page, limit });
  return {
    activities: body.activities.map(toActivity),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** Bounds the extra requests one scroll can make. */
const MAX_EXTRA_PAGES = 5;

/**
 * What the people and collections you follow have been up to, newest first.
 * The API drops activities it can't fill in after paging, so a page can come
 * back empty with more behind it: those are skipped, and `page` is the last
 * one fetched. Pages are 1-based.
 */
export async function listFollowingFeed(
  page = 1,
  limit = 20,
): Promise<FeedPage> {
  let result = await fetchFollowingPage(page, limit);
  for (
    let extra = 0;
    extra < MAX_EXTRA_PAGES && result.activities.length === 0 && result.hasMore;
    extra++
  ) {
    result = await fetchFollowingPage(result.page + 1, limit);
  }
  return result;
}

import {
  cardPreview,
  collectionPreview,
  connectionPreview,
  noteBy,
  toActivityCollection,
  toActivityUser,
  type Activity,
  type ActivityPreview,
  type CardWire,
  type CollectionWire,
  type ConnectionWire,
  type UserWire,
} from "./activity";
import type { AnnotationCardWire, PaginationWire } from "./annotations";
import { getClient, unwrap, xrpcGet } from "./semble";

export interface Notification extends Activity {
  isRead: boolean;
  /** Someone followed you, so the row offers to follow them back. */
  isNewFollower: boolean;
}

export interface NotificationsPage {
  notifications: Notification[];
  page: number;
  hasMore: boolean;
}

/** Every variant's fields at once; which are set depends on `type`. */
interface NotificationWire {
  id: string;
  type: string;
  user: UserWire;
  createdAt: string;
  read: boolean;
  card?: CardWire;
  collections?: CollectionWire[];
  connection?: ConnectionWire;
  mentionSource?: string;
  mentionCollection?: CollectionWire;
  annotations?: AnnotationCardWire[];
}

/**
 * The sentence after the user's name, worded as in the web app. When it names
 * collections, it ends where their names begin.
 */
function describe(item: NotificationWire): string {
  const isInCollection = !!item.collections?.length;
  const isAnnotation = item.card?.type === "ANNOTATION";
  const yours = isAnnotation ? "your annotation" : "your card";
  switch (item.type) {
    case "USER_ADDED_YOUR_CARD":
      return `added ${yours} to${isInCollection ? "" : " their library"}`;
    case "USER_ADDED_YOUR_BSKY_POST":
      return `added your post to${isInCollection ? "" : " their library"}`;
    case "USER_ADDED_YOUR_COLLECTION":
      return `added your collection to${isInCollection ? "" : " their library"}`;
    case "USER_ADDED_TO_YOUR_COLLECTION":
      return `added ${isAnnotation ? "an annotation" : "a card"} to${isInCollection ? "" : " your collection"}`;
    case "SUBSCRIBED_USER_ADDED_CARD":
    case "USER_ADDED_CARD_TO_SUBSCRIBED_COLLECTION":
      return `added ${isAnnotation ? "an annotation" : "a card"} to${isInCollection ? "" : " their library"}`;
    case "USER_ADDED_SUBSCRIBED_COLLECTION":
      return isInCollection
        ? "added a collection you're subscribed to into"
        : "saved a collection you're subscribed to";
    case "USER_FOLLOWED_YOU":
      return "started following you";
    case "USER_FOLLOWED_YOUR_COLLECTION":
      return `started following${isInCollection ? "" : " your collection"}`;
    case "USER_CONNECTED_YOUR_URL":
      return "connected a card in your library";
    case "USER_CONNECTED_YOUR_POST":
      return "connected your post";
    case "USER_CONNECTED_YOUR_COLLECTION":
      return "connected your collection";
    case "USER_CONNECTED_YOUR_ANNOTATION":
      return "connected an annotation in your library";
    case "SUBSCRIBED_USER_MADE_CONNECTION":
      return "made a connection";
    case "USER_CONNECTED_SUBSCRIBED_COLLECTION":
      return "connected a collection you're subscribed to";
    case "USER_ANNOTATED_YOUR_URL":
      return "annotated a link in your library";
    case "SUBSCRIBED_USER_ANNOTATED_URL":
      return "annotated a passage";
    case "USER_MENTIONED_YOU":
      switch (item.mentionSource) {
        case "CONNECTION":
          return "mentioned you in a connection";
        case "COLLECTION":
          return "mentioned you in a collection";
        case "ANNOTATION":
          return "mentioned you in an annotation";
        default:
          return "mentioned you in a note";
      }
    default:
      // A type newer than this build: whatever it carries still shows below
      return isInCollection ? "was active in" : "did something new on Semble";
  }
}

function toNotification(item: NotificationWire): Notification {
  const previews: ActivityPreview[] = [
    ...(item.card ? [cardPreview(item.card)] : []),
    ...(item.connection ? [connectionPreview(item.connection)] : []),
    ...(item.mentionCollection
      ? [collectionPreview(item.mentionCollection)]
      : []),
    // The collections followed, which are yours
    ...(item.type === "USER_FOLLOWED_YOUR_COLLECTION"
      ? (item.collections ?? []).map(collectionPreview)
      : []),
    ...(item.annotations ?? []).map((card) =>
      cardPreview({ ...card, type: "ANNOTATION" }),
    ),
  ];
  return {
    id: item.id,
    type: item.type,
    user: toActivityUser(item.user),
    createdAt: item.createdAt,
    text: describe(item),
    collections: (item.collections ?? []).map(toActivityCollection),
    note:
      item.connection?.connection.note || noteBy(item.card, item.user.id),
    previews,
    isRead: item.read,
    isNewFollower: item.type === "USER_FOLLOWED_YOU",
  };
}

/** The signed-in user's notifications, newest first. Pages are 1-based. */
export async function listNotifications(
  page = 1,
  limit = 20,
): Promise<NotificationsPage> {
  // No `unreadOnly`: the server coerces the string "false" to true
  const body = await xrpcGet<{
    notifications: NotificationWire[];
    pagination: PaginationWire;
  }>("network.cosmik.notification.list", { page, limit });
  return {
    notifications: body.notifications.flatMap((item) => {
      try {
        return [toNotification(item)];
      } catch {
        // One this build can't read shouldn't take the others with it
        return [];
      }
    }),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

export async function getUnreadCount(): Promise<number> {
  const body = await unwrap(getClient().notifications.unreadCount());
  return body.unreadCount;
}

export async function markNotificationsRead(ids: string[]): Promise<void> {
  await unwrap(
    getClient().notifications.markRead({ body: { notificationIds: ids } }),
  );
}

export async function markAllNotificationsRead(): Promise<void> {
  await unwrap(getClient().notifications.markAllRead({ body: {} }));
}

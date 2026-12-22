import {
  toAnnotationCard,
  type AnnotationCard,
  type AnnotationCardWire,
  type ConnectionEndpointWire,
} from "./annotations";
import { toMetadata, type SimilarUrl } from "./library";
import { isBotAccount } from "./savers";
import { sembleCollectionUrl, sembleProfileUrl } from "./sembleWeb";

/**
 * What someone did on Semble: the shape a notification is mapped to for its
 * row.
 */
export interface Activity {
  id: string;
  /** The kind of notification, which picks its icon. */
  type: string;
  user: ActivityUser;
  createdAt: string;
  /** What they did, following their name: "added your card to". */
  text: string;
  /** Collections that finish the sentence, when there are any. */
  collections: ActivityCollection[];
  /** What they wrote alongside it. */
  note?: string;
  previews: ActivityPreview[];
}

export interface ActivityUser {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  isFollowing?: boolean;
  /** Whether they label their own account as a bot. */
  isBot: boolean;
}

/** A user as the API sends one. */
export interface UserWire extends Omit<ActivityUser, "isBot"> {
  labels?: { val: string; src: string }[];
}

export interface ActivityCollection {
  id: string;
  name: string;
  href: string;
  description?: string;
  cardCount: number;
  /** Whether anyone can add to it. */
  isOpen: boolean;
  updatedAt?: string;
}

/** The things an activity is about, each drawn as a card under it. */
export type ActivityPreview =
  | ActivityEnd
  | { kind: "collection"; id: string; collection: ActivityCollection }
  | {
      kind: "connection";
      id: string;
      type?: string;
      source: ActivityEnd;
      target: ActivityEnd;
    };

/** What a connection can join: a page, or a passage of one. */
export type ActivityEnd =
  | { kind: "page"; id: string; page: SimilarUrl }
  | { kind: "passage"; id: string; card: AnnotationCard };

// -- wire shapes: @semble.so/api 0.0.10 predates the annotation variants --

export interface CollectionWire {
  id: string;
  uri?: string;
  name: string;
  description?: string;
  cardCount: number;
  accessType?: "OPEN" | "CLOSED";
  updatedAt?: string;
  author: { handle: string };
}

interface UrlCardWire {
  id: string;
  type: "URL";
  url: string;
  cardContent: Parameters<typeof toMetadata>[0];
  urlLibraryCount: number;
  urlInLibrary?: boolean;
  urlConnectionCount?: number;
  urlIsConnected?: boolean;
  note?: { text: string };
  author: { id: string };
}

export type CardWire = UrlCardWire | (AnnotationCardWire & { type: "ANNOTATION" });

export interface ConnectionWire {
  connection: { id: string; type?: string; note?: string };
  source: ConnectionEndpointWire;
  target: ConnectionEndpointWire;
}

export function toActivityUser(user: UserWire): ActivityUser {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    avatarUrl: user.avatarUrl,
    isFollowing: user.isFollowing,
    isBot: isBotAccount(user),
  };
}

export function toActivityCollection(col: CollectionWire): ActivityCollection {
  const rkey = col.uri?.split("/").pop();
  return {
    id: col.id,
    name: col.name,
    // Without a record key, the author's profile lists their collections
    href: rkey
      ? sembleCollectionUrl(col.author.handle, rkey)
      : sembleProfileUrl(col.author.handle),
    description: col.description,
    cardCount: col.cardCount,
    isOpen: col.accessType === "OPEN",
    updatedAt: col.updatedAt,
  };
}

export function cardPreview(card: CardWire): ActivityPreview {
  if (card.type === "ANNOTATION") {
    return { kind: "passage", id: card.id, card: toAnnotationCard(card) };
  }
  return {
    kind: "page",
    id: card.id,
    page: {
      metadata: toMetadata({ ...card.cardContent, url: card.url }),
      libraryCount: card.urlLibraryCount,
      inLibrary: card.urlInLibrary ?? false,
      connectionCount: card.urlConnectionCount ?? 0,
      isConnected: card.urlIsConnected ?? false,
    },
  };
}

/** The page card's note, if it's the acting user's own rather than yours. */
export function noteBy(
  card: CardWire | undefined,
  userId: string,
): string | undefined {
  // A passage shows its note with its quote
  if (card?.type !== "URL" || card.author.id !== userId) return undefined;
  return card.note?.text;
}

function toEnd(endpoint: ConnectionEndpointWire): ActivityEnd {
  if (endpoint.type === "CARD") {
    const { card } = endpoint;
    return { kind: "passage", id: card.id, card: toAnnotationCard(card) };
  }
  return {
    kind: "page",
    id: endpoint.url,
    page: {
      metadata: toMetadata({ ...endpoint.metadata, url: endpoint.url }),
      libraryCount: endpoint.urlLibraryCount,
      inLibrary: endpoint.urlInLibrary ?? false,
      connectionCount: endpoint.urlConnectionCount ?? 0,
      isConnected: endpoint.urlIsConnected ?? false,
    },
  };
}

/** A collection's card, with a strip of what's in it. */
export function collectionPreview(col: CollectionWire): ActivityPreview {
  return {
    kind: "collection",
    id: col.id,
    collection: toActivityCollection(col),
  };
}

export function connectionPreview(item: ConnectionWire): ActivityPreview {
  return {
    kind: "connection",
    id: item.connection.id,
    type: item.connection.type,
    source: toEnd(item.source),
    target: toEnd(item.target),
  };
}

/**
 * Passage-annotation endpoints, called directly until the SDK exposes them
 * (see {@link xrpcGet}/{@link xrpcPost} in semble.ts). When the SDK catches
 * up, each function here swaps its direct call for the matching client method
 * without touching the hooks.
 */
import { xrpcGet, xrpcPost } from "./semble";
import {
  toCollectionSummary,
  toMetadata,
  type CollectionSummary,
  type UrlMetadata,
} from "./library";
import type { ConnectionCurator } from "./connections";

/** Pinpoints a quoted passage within a page (W3C Web Annotation shape). */
export interface TextQuoteSelector {
  type: "TextQuoteSelector";
  exact: string;
  prefix?: string;
  suffix?: string;
}

/** The author fields annotation views display. */
export interface AnnotationUser {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
}

/** A single user's saved annotation card on a passage. */
export interface AnnotationCard {
  id: string;
  url: string;
  /** Stable content ID of the quoted passage — shared by every card on it. */
  cid: string;
  selectors: TextQuoteSelector[];
  note: string;
  libraryCount: number;
  connectionCount?: number;
  createdAt: string;
  updatedAt: string;
  author: AnnotationUser;
}

/** Sort fields shared by the card-sorted annotation lists. */
export type AnnotationSortField = "createdAt" | "updatedAt" | "libraryCount";

export type SortOrder = "asc" | "desc";

// -- wire shapes (mapped at the boundary; activity.ts reads them too) --

export interface AnnotationCardWire {
  id: string;
  url: string;
  cid: string;
  libraryCount: number;
  connectionCount?: number;
  selectors: TextQuoteSelector[];
  note?: string;
  createdAt: string;
  updatedAt: string;
  author: AnnotationUser;
}

interface CollectionWire {
  id: string;
  name: string;
  cardCount: number;
  accessType?: "OPEN" | "CLOSED";
}

export interface PaginationWire {
  currentPage: number;
  hasMore: boolean;
}

type UrlMetadataWire = Parameters<typeof toMetadata>[0];

/** Connection endpoints: a flat URL view, or an annotation card. */
export type ConnectionEndpointWire =
  | {
      type: "URL";
      url: string;
      metadata: UrlMetadataWire;
      urlLibraryCount: number;
      urlInLibrary?: boolean;
      urlConnectionCount?: number;
      urlIsConnected?: boolean;
    }
  | { type: "CARD"; card: AnnotationCardWire };

export function toAnnotationCard(card: AnnotationCardWire): AnnotationCard {
  return {
    id: card.id,
    url: card.url,
    cid: card.cid,
    selectors: card.selectors,
    note: card.note ?? "",
    libraryCount: card.libraryCount,
    connectionCount: card.connectionCount,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
    author: card.author,
  };
}

// -- mutations --

export interface AddAnnotationInput {
  url: string;
  /** 1–4 selectors pinpointing the passage. */
  selectors: TextQuoteSelector[];
  note?: string;
  collectionIds?: string[];
  /** The card that led here, when saving from another card's context. */
  viaCardId?: string;
}

export interface AddedAnnotation {
  annotationCardId: string;
  /** Stable passage content ID (identical across users on the same passage). */
  annotationCid: string;
}

/**
 * Saves a passage annotation on a URL. The page itself is not saved to the
 * caller's library; that takes its own call.
 */
export async function addAnnotation(
  input: AddAnnotationInput,
): Promise<AddedAnnotation> {
  const note = input.note?.trim();
  return xrpcPost("network.cosmik.card.addAnnotation", {
    url: input.url,
    selectors: input.selectors,
    note: note ? note : undefined,
    collectionIds: input.collectionIds?.length
      ? input.collectionIds
      : undefined,
    viaCardId: input.viaCardId,
  });
}

export interface UpdateAnnotationAssociationsInput {
  cardId: string;
  /** Omit to leave unchanged; empty/whitespace-only clears the note. */
  note?: string;
  addToCollections?: string[];
  removeFromCollections?: string[];
  /** Notifies that card's author when editing from its context. */
  viaCardId?: string;
}

export interface UpdatedAnnotationAssociations {
  annotationCardId: string;
  addedToCollections: string[];
  removedFromCollections: string[];
}

/** Updates a saved annotation card: its note and/or collection membership. */
export async function updateAnnotationAssociations(
  input: UpdateAnnotationAssociationsInput,
): Promise<UpdatedAnnotationAssociations> {
  // `note` is passed through verbatim: the endpoint treats an absent key as
  // "unchanged" and a blank one as "cleared" (unlike the URL-card endpoint,
  // which rejects blanks — no client-side delete dance needed here).
  return xrpcPost("network.cosmik.card.updateAnnotationAssociations", {
    cardId: input.cardId,
    note: input.note,
    addToCollections: input.addToCollections,
    removeFromCollections: input.removeFromCollections,
    viaCardId: input.viaCardId,
  });
}

// -- queries --

export interface AnnotationLibraryStatus {
  /** The viewer's own card on this passage, once they've made one. */
  card?: AnnotationCard;
  /** Collections containing the viewer's card. */
  collections: CollectionSummary[];
  /**
   * True when the viewer curated a connection with any passage-matching card
   * (any author, either endpoint) — the annotation analog of `urlIsConnected`.
   * Populated even when the viewer has no card of their own.
   */
  isConnected: boolean;
}

/** Saved/unsaved state for a passage — the annotation analog of loadUrlState. */
export async function getAnnotationLibraryStatus(
  url: string,
  exact: string,
): Promise<AnnotationLibraryStatus> {
  const body = await xrpcGet<{
    card?: AnnotationCardWire;
    collections?: CollectionWire[];
    isConnected?: boolean;
  }>("network.cosmik.card.getAnnotationLibraryStatus", { url, exact });
  return {
    card: body.card ? toAnnotationCard(body.card) : undefined,
    collections: (body.collections ?? []).map(toCollectionSummary),
    isConnected: body.isConnected ?? false,
  };
}

/** One user's card within a passage aggregate (capped preview, notes first). */
export interface AnnotationCardSummary {
  cardId: string;
  /** Who saved it — by id only; the passage list carries no profiles. */
  userId: string;
  note: string;
  createdAt: string;
}

/** A unique passage (url + normalized exact), aggregated across users. */
export interface AnnotationPassage {
  /** The latest card on the passage (its id keys refreshes). */
  id: string;
  url: string;
  cid: string;
  selectors: TextQuoteSelector[];
  /** Distinct users who saved the passage. */
  libraryCount: number;
  connectionCount?: number;
  /** Earliest card's timestamp. */
  createdAt: string;
  /** Latest activity across cards. */
  updatedAt: string;
  cards: AnnotationCardSummary[];
}

export const passageQuote = (passage: Pick<AnnotationPassage, "selectors">) =>
  passage.selectors.find((s) => s.type === "TextQuoteSelector")?.exact ?? "";

export interface AnnotationsPage {
  annotations: AnnotationPassage[];
  page: number;
  hasMore: boolean;
}

/**
 * Lists every annotated passage on a URL — one entry per unique passage, not
 * per card. Pages are 1-based. Pass `authorIds` to restrict cards to those
 * authors; passage counts stay entity-level across all authors.
 */
export async function listAnnotationsForUrl(
  url: string,
  page = 1,
  limit = 20,
  sortBy: AnnotationSortField = "createdAt",
  sortOrder: SortOrder = "desc",
  authorIds?: string[],
): Promise<AnnotationsPage> {
  const body = await xrpcGet<{
    annotations: {
      id: string;
      url: string;
      cid: string;
      libraryCount: number;
      connectionCount?: number;
      selectors: TextQuoteSelector[];
      createdAt: string;
      updatedAt: string;
      annotationCards: {
        cardId: string;
        userId: string;
        note?: string;
        createdAt: string;
      }[];
    }[];
    pagination: PaginationWire;
  }>("network.cosmik.card.getAnnotationsForUrl", {
    url,
    page,
    limit,
    sortBy,
    sortOrder,
    authorIds,
  });
  return {
    annotations: body.annotations.map((passage) => ({
      id: passage.id,
      url: passage.url,
      cid: passage.cid,
      selectors: passage.selectors,
      libraryCount: passage.libraryCount,
      connectionCount: passage.connectionCount,
      createdAt: passage.createdAt,
      updatedAt: passage.updatedAt,
      cards: passage.annotationCards.map((card) => ({
        cardId: card.cardId,
        userId: card.userId,
        note: card.note ?? "",
        createdAt: card.createdAt,
      })),
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** Page size for {@link listAllAnnotationsForUrl}; the endpoint's maximum. */
const ALL_ANNOTATIONS_PAGE_SIZE = 100;

/**
 * Every annotated passage on a URL, across all pages (oldest first, so a
 * page that grows mid-walk only adds to the end). Pass `authorIds` to keep
 * only those authors' passages.
 */
export async function listAllAnnotationsForUrl(
  url: string,
  authorIds?: string[],
): Promise<AnnotationPassage[]> {
  const passages: AnnotationPassage[] = [];
  for (let page = 1; ; page++) {
    const result = await listAnnotationsForUrl(
      url,
      page,
      ALL_ANNOTATIONS_PAGE_SIZE,
      "createdAt",
      "asc",
      authorIds,
    );
    passages.push(...result.annotations);
    if (!result.hasMore) return passages;
  }
}

export interface AnnotationLookup {
  annotation?: AnnotationCard;
  cid: string;
  /** Echoed when the annotation was resolved by cid. */
  exact?: string;
  /** Entity-level counts across all matching cards. */
  collectionCount?: number;
  noteCount?: number;
}

/**
 * Resolves an annotation by its stable cid, or by url + exact (refined).
 * `annotation` is omitted when nothing matches.
 */
export async function getAnnotation(input: {
  cid?: string;
  url?: string;
  exact?: string;
}): Promise<AnnotationLookup> {
  const body = await xrpcGet<{
    annotation?: AnnotationCardWire;
    cid: string;
    exact?: string;
    collectionCount?: number;
    noteCount?: number;
  }>("network.cosmik.card.getAnnotation", input);
  return {
    annotation: body.annotation ? toAnnotationCard(body.annotation) : undefined,
    cid: body.cid,
    exact: body.exact,
    collectionCount: body.collectionCount,
    noteCount: body.noteCount,
  };
}

export interface AnnotationNote {
  id: string;
  note: string;
  author: AnnotationUser;
  createdAt: string;
  updatedAt: string;
}

export interface AnnotationNotesPage {
  notes: AnnotationNote[];
  page: number;
  hasMore: boolean;
}

/** Lists the notes attached to a passage, across all users. Pages are 1-based. */
export async function listNotesForAnnotation(
  url: string,
  exact: string,
  page = 1,
  limit = 20,
  sortBy: AnnotationSortField = "createdAt",
): Promise<AnnotationNotesPage> {
  const body = await xrpcGet<{
    notes: {
      id: string;
      note: string;
      author: AnnotationUser;
      createdAt: string;
      updatedAt: string;
    }[];
    pagination: PaginationWire;
  }>("network.cosmik.card.getNotesForAnnotation", {
    url,
    exact,
    page,
    limit,
    sortBy,
    sortOrder: "desc",
  });
  return {
    notes: body.notes,
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

export interface AnnotationSaver {
  user: AnnotationUser;
  /** The user's card on the passage. */
  cardId: string;
  note: string;
  /** When the user's card was created. */
  savedAt: string;
}

export interface AnnotationSaversPage {
  savers: AnnotationSaver[];
  page: number;
  hasMore: boolean;
}

/**
 * Lists the users who have saved a passage (with their card's note), newest
 * first — the annotation analog of listSaversForUrl. Pages are 1-based.
 */
export async function listSaversForAnnotation(
  url: string,
  exact: string,
  page = 1,
  limit = 20,
  sortBy: AnnotationSortField = "createdAt",
): Promise<AnnotationSaversPage> {
  const body = await xrpcGet<{
    libraries: { user: AnnotationUser; card: AnnotationCardWire }[];
    pagination: PaginationWire;
  }>("network.cosmik.card.getLibrariesForAnnotation", {
    url,
    exact,
    page,
    limit,
    sortBy,
    sortOrder: "desc",
  });
  return {
    savers: body.libraries.map((item) => ({
      user: item.user,
      cardId: item.card.id,
      note: item.card.note ?? "",
      savedAt: item.card.createdAt,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

export interface AnnotationCollectionsPage {
  collections: CollectionSummary[];
  page: number;
  hasMore: boolean;
}

/** Sort fields for collection lists containing a passage. */
export type AnnotationCollectionSortField =
  | "name"
  | "createdAt"
  | "updatedAt"
  | "cardCount"
  | "addedAt";

/**
 * Lists the collections (across all users) containing a passage, most
 * recently added first — the annotation analog of listCollectionsForUrl.
 * Pages are 1-based.
 */
export async function listCollectionsForAnnotation(
  url: string,
  exact: string,
  page = 1,
  limit = 20,
  sortBy: AnnotationCollectionSortField = "addedAt",
): Promise<AnnotationCollectionsPage> {
  const body = await xrpcGet<{
    collections: CollectionWire[];
    pagination: PaginationWire;
  }>("network.cosmik.collection.getForAnnotation", {
    url,
    exact,
    page,
    limit,
    sortBy,
    sortOrder: "desc",
  });
  return {
    collections: body.collections.map(toCollectionSummary),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** The far end of an annotation connection: a page, or another passage. */
export type AnnotationConnectionTarget =
  | {
      kind: "url";
      url: string;
      metadata: UrlMetadata;
      /** How many users have the target URL in their library. */
      libraryCount: number;
      /** Whether the current user already has the target URL saved. */
      inLibrary: boolean;
      connectionCount?: number;
    }
  | {
      kind: "annotation";
      card: AnnotationCard;
    };

export interface AnnotationConnection {
  id: string;
  /** The relationship type, when set (free-form strings pass through). */
  type?: string;
  note: string;
  curator: ConnectionCurator;
  /** The other end — the annotation is always the source endpoint. */
  target: AnnotationConnectionTarget;
  createdAt: string;
}

/** From the passage's side: forward is out of it, backward is into it. */
export type AnnotationConnectionDirection = "forward" | "backward" | "both";

export interface AnnotationConnectionsPage {
  connections: AnnotationConnection[];
  page: number;
  hasMore: boolean;
}

function toAnnotationTarget(
  endpoint: ConnectionEndpointWire,
): AnnotationConnectionTarget {
  if (endpoint.type === "CARD") {
    return { kind: "annotation", card: toAnnotationCard(endpoint.card) };
  }
  return {
    kind: "url",
    url: endpoint.url,
    metadata: toMetadata(endpoint.metadata),
    libraryCount: endpoint.urlLibraryCount,
    inLibrary: endpoint.urlInLibrary ?? false,
    connectionCount: endpoint.urlConnectionCount,
  };
}

/**
 * Lists connections where a passage-matching card is an endpoint. The
 * annotation is normalized to the source, so `target` is the far end; targets
 * can be URLs or other passages (annotation-to-annotation links). Pages are
 * 1-based.
 */
export async function listConnectionsForAnnotation(
  url: string,
  exact: string,
  page = 1,
  limit = 20,
  filters?: {
    /** Default: both, which doesn't say which way each one goes. */
    direction?: AnnotationConnectionDirection;
    connectionTypes?: string[];
  },
): Promise<AnnotationConnectionsPage> {
  const body = await xrpcGet<{
    connections: {
      connection: {
        id: string;
        type?: string;
        note?: string;
        createdAt: string;
        updatedAt: string;
        curator: ConnectionCurator;
      };
      source: ConnectionEndpointWire;
      target: ConnectionEndpointWire;
    }[];
    pagination: PaginationWire;
  }>("network.cosmik.connection.getForAnnotation", {
    url,
    exact,
    direction: filters?.direction,
    connectionTypes: filters?.connectionTypes,
    page,
    limit,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  return {
    connections: body.connections.map((item) => ({
      id: item.connection.id,
      type: item.connection.type,
      note: item.connection.note ?? "",
      curator: item.connection.curator,
      target: toAnnotationTarget(item.target),
      createdAt: item.connection.createdAt,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

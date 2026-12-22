import { createClientFor, getClient, setApiKey, unwrap } from "./semble";

export interface UrlMetadata {
  url: string;
  title?: string;
  siteName?: string;
  imageUrl?: string;
  description?: string;
}

export type CollectionAccessType = "OPEN" | "CLOSED";

export interface CollectionSummary {
  id: string;
  name: string;
  cardCount?: number;
  /** "OPEN" collections accept cards from anyone; "CLOSED" are personal. */
  accessType?: CollectionAccessType;
}

export interface UrlState {
  /** Present when the URL is already saved in the user's library. */
  cardId?: string;
  /** Id of the attached note card, when the saved card has a note. */
  noteCardId?: string;
  /**
   * The saved card's metadata — present only when the URL is in the library
   * (it comes free with the status check). Unsaved URLs load theirs separately
   * via {@link getUrlMetadata} so the popup never waits on it.
   */
  metadata?: UrlMetadata;
  note: string;
  /** Ids of the collections that currently contain this URL. */
  collectionIds: string[];
  /**
   * Summaries of the collections that currently contain this URL (with names
   * and access type) — used to render pre-selected collections that aren't in
   * the picker's fetched lists (e.g. open collections owned by others).
   */
  collections: CollectionSummary[];
}

export interface UrlStats {
  /** How many users have this URL in their library. */
  saves: number;
  /** How many collections (across all users) contain this URL. */
  collections: number;
  /** How many note cards are attached to this URL. */
  notes: number;
  /**
   * Unique annotations (url + normalized exact text) on this URL — many users
   * saving the same passage count once.
   */
  annotations: number;
  /** Total connections (incoming + outgoing) for this URL. */
  connections: number;
}

export interface SimilarUrl {
  metadata: UrlMetadata;
  /** How many users have this URL in their library. */
  libraryCount: number;
  /** Whether the current user already has this URL saved. */
  inLibrary: boolean;
  /** How many connections have this URL at either end. */
  connectionCount: number;
  /** Whether the current user made one of them. */
  isConnected: boolean;
}

export interface MyProfile {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
}

/** Narrows the API's card content to the metadata fields we display. */
export function toMetadata(content: {
  url: string;
  title?: string;
  siteName?: string;
  imageUrl?: string;
  description?: string;
}): UrlMetadata {
  return {
    url: content.url,
    title: content.title,
    siteName: content.siteName,
    imageUrl: content.imageUrl,
    description: content.description,
  };
}

function toMyProfile(body: {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
}): MyProfile {
  return {
    id: body.id,
    name: body.name,
    handle: body.handle,
    avatarUrl: body.avatarUrl,
  };
}

/** The signed-in user's profile (subset of fields we use). */
export async function getMyProfile(): Promise<MyProfile> {
  return toMyProfile(await unwrap(getClient().users.myProfile()));
}

/** `identifier` is a user id (DID) or handle. */
export async function getUserProfile(identifier: string): Promise<MyProfile> {
  return toMyProfile(
    await unwrap(getClient().users.userProfile({ query: { identifier } })),
  );
}

/**
 * Validates a candidate API key by fetching the profile with a throwaway
 * client, and persists it only if the call succeeds. Throws (without saving)
 * when the key is rejected or the request fails.
 */
export async function validateAndSaveApiKey(key: string): Promise<MyProfile> {
  const profile = toMyProfile(
    await unwrap(createClientFor(key).users.myProfile()),
  );
  await setApiKey(key);
  return profile;
}

/** Narrows an API collection to the summary fields the picker uses. */
export function toCollectionSummary(col: {
  id: string;
  name: string;
  cardCount?: number;
  accessType?: CollectionAccessType;
}): CollectionSummary {
  return {
    id: col.id,
    name: col.name,
    cardCount: col.cardCount,
    accessType: col.accessType,
  };
}

export async function listMyCollections(input?: {
  searchText?: string;
}): Promise<CollectionSummary[]> {
  const body = await unwrap(
    getClient().collections.myCollections({
      query: { limit: 100, searchText: input?.searchText?.trim() || undefined },
    }),
  );
  return body.collections.map(toCollectionSummary);
}

/** Open collections the given user has contributed to (their id as identifier). */
export async function listOpenContributedCollections(
  identifier: string,
): Promise<CollectionSummary[]> {
  const body = await unwrap(
    getClient().collections.openWithContributor({
      query: { identifier, limit: 100 },
    }),
  );
  return body.collections.map(toCollectionSummary);
}

/** Full-text collection search, optionally narrowed to an access type. */
export async function searchCollections(input: {
  searchText: string;
  accessType?: CollectionAccessType;
}): Promise<CollectionSummary[]> {
  const body = await unwrap(
    getClient().collections.searchCollections({
      query: {
        searchText: input.searchText.trim(),
        accessType: input.accessType,
        limit: 100,
      },
    }),
  );
  return body.collections.map(toCollectionSummary);
}

export interface RecommendedCollections {
  /** The user's own collections that contain URLs similar to the given one. */
  myCollections: CollectionSummary[];
  /** Open collections from across the network (excluding the user's own). */
  openCollections: CollectionSummary[];
}

/**
 * Collections recommended for saving the given URL to — those containing
 * semantically similar URLs, ranked by how many each contains.
 */
export async function getRecommendedCollectionsForUrl(
  url: string,
): Promise<RecommendedCollections> {
  const body = await unwrap(
    getClient().collections.recommendedCollectionsForUrl({ query: { url } }),
  );
  return {
    myCollections: body.myCollections.map(toCollectionSummary),
    // The network set is open collections by definition; default the access
    // type so the seedling badge renders even if the API omits it.
    openCollections: body.openCollections.map((col) =>
      toCollectionSummary({ ...col, accessType: col.accessType ?? "OPEN" }),
    ),
  };
}

/**
 * Lightweight saved/unsaved check for a URL — used by the background script to
 * set the toolbar badge. Unlike {@link loadUrlState} it never falls through to
 * fetching metadata, so it's a single request.
 */
export async function isUrlInLibrary(url: string): Promise<boolean> {
  const status = await unwrap(
    getClient().cards.urlLibraryStatus({ query: { url } }),
  );
  return !!status.card;
}

/**
 * Loads the saved/unsaved state for a URL — a single request. Metadata is only
 * included when the URL is saved; otherwise use {@link getUrlMetadata}.
 */
export async function loadUrlState(url: string): Promise<UrlState> {
  const status = await unwrap(
    getClient().cards.urlLibraryStatus({ query: { url } }),
  );
  const collections = (status.collections ?? []).map(toCollectionSummary);
  const collectionIds = collections.map((col) => col.id);

  if (status.card) {
    return {
      cardId: status.card.id,
      noteCardId: status.card.note?.id,
      note: status.card.note?.text ?? "",
      collectionIds,
      collections,
      metadata: toMetadata(status.card.cardContent),
    };
  }

  return {
    cardId: undefined,
    noteCardId: undefined,
    note: "",
    collectionIds: [],
    collections: [],
  };
}

/** Title/description/image for a URL's preview card. */
export async function getUrlMetadata(url: string): Promise<UrlMetadata> {
  const meta = await unwrap(getClient().cards.urlMetadata({ query: { url } }));
  return toMetadata(meta.metadata);
}

/** Aggregated Semble-wide stats for a URL (null when the API returns none). */
export async function getUrlStats(url: string): Promise<UrlStats | null> {
  const body = await unwrap(
    getClient().cards.urlMetadata({ query: { url, includeStats: true } }),
  );
  if (!body.stats) return null;
  // The API sends annotationCount, but @semble.so/api's contract doesn't type
  // it yet (ts-rest doesn't parse responses, so it's on the wire). Read it
  // through this cast and drop the cast once the client ships the field.
  const stats = body.stats as typeof body.stats & { annotationCount?: number };
  return {
    saves: stats.libraryCount,
    collections: stats.collectionCount,
    notes: stats.noteCount,
    annotations: stats.annotationCount ?? 0,
    connections: stats.connections.all.total,
  };
}

/** First-time save. Returns the new card id. */
export async function addToLibrary(input: {
  url: string;
  note?: string;
  collectionIds?: string[];
}): Promise<string> {
  const body = await unwrap(
    getClient().cards.addUrlToLibrary({
      body: {
        url: input.url,
        note: input.note?.trim() ? input.note.trim() : undefined,
        collectionIds: input.collectionIds?.length
          ? input.collectionIds
          : undefined,
      },
    }),
  );
  return body.urlCardId;
}

/**
 * Updates an already-saved card: its note and/or collection membership.
 *
 * The update endpoint rejects an empty note, so clearing the note (empty
 * `note` with a `noteCardId`) instead deletes the note card itself.
 */
export async function updateCard(input: {
  cardId: string;
  /** New note text; empty/whitespace removes the existing note, if any. */
  note?: string;
  /** Id of the card's current note card (required to remove the note). */
  noteCardId?: string;
  addToCollections?: string[];
  removeFromCollections?: string[];
}): Promise<void> {
  const note = input.note?.trim() ? input.note : undefined;
  if (
    note ||
    input.addToCollections?.length ||
    input.removeFromCollections?.length
  ) {
    await unwrap(
      getClient().cards.urlCardAssociations({
        body: {
          cardId: input.cardId,
          note,
          addToCollections: input.addToCollections,
          removeFromCollections: input.removeFromCollections,
        },
      }),
    );
  }
  // Note cleared: delete the note card (notes are cards in the library).
  if (input.note !== undefined && !note && input.noteCardId) {
    await removeFromLibrary(input.noteCardId);
  }
}

/** Removes a card from the user's library. */
export async function removeFromLibrary(cardId: string): Promise<void> {
  await unwrap(getClient().cards.removeFromLibrary({ body: { cardId } }));
}

/** Creates a collection and returns its id. */
export async function createCollection(input: {
  name: string;
  accessType?: CollectionAccessType;
}): Promise<string> {
  const body = await unwrap(
    getClient().collections.createCollection({
      body: { name: input.name.trim(), accessType: input.accessType },
    }),
  );
  return body.collectionId;
}

export interface SimilarUrlsPage {
  urls: SimilarUrl[];
  page: number;
  hasMore: boolean;
}

/** The fields the search/similar-URL mappings read off each hit. */
interface UrlHit {
  metadata: {
    url: string;
    title?: string;
    siteName?: string;
    imageUrl?: string;
    description?: string;
  };
  urlLibraryCount: number;
  urlInLibrary?: boolean;
  urlConnectionCount?: number;
  urlIsConnected?: boolean;
}

/**
 * Wire compat for annotation search: the response's `urls` array was renamed
 * `results` (items widened to a URL|annotation union — we request URL-only via
 * `cardType`, so hits keep this shape). Read both until the SDK types catch up.
 */
function urlHits(body: { urls: UrlHit[] }): UrlHit[] {
  return (body as { results?: UrlHit[] }).results ?? body.urls;
}

/** Content types the similar-URLs search can be narrowed to. */
export const URL_TYPES = [
  "article",
  "link",
  "book",
  "research",
  "audio",
  "video",
  "social",
  "event",
  "software",
] as const;

export type UrlType = (typeof URL_TYPES)[number];

/** Finds URLs similar to the given one. Pages are 1-based. */
export async function findSimilarUrls(
  url: string,
  page = 1,
  limit = 20,
  urlType?: UrlType,
): Promise<SimilarUrlsPage> {
  const body = await unwrap(
    getClient().search.similarUrls({
      // `cardType` postdates the SDK types, so it's spread in untyped (same
      // loophole ts-rest leaves open at runtime). URL-only because the UI
      // renders URL cards; annotation hits would break the mapping below.
      query: { url, page, limit, urlType, ...({ cardType: "URL" } as object) },
    }),
  );
  return {
    urls: urlHits(body).map((u) => ({
      metadata: toMetadata(u.metadata),
      libraryCount: u.urlLibraryCount,
      inLibrary: u.urlInLibrary ?? false,
      connectionCount: u.urlConnectionCount ?? 0,
      isConnected: u.urlIsConnected ?? false,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** A page of search results (reuses the {@link SimilarUrl} shape). */
export interface SearchPage {
  urls: SimilarUrl[];
  page: number;
  hasMore: boolean;
}

/**
 * Full-text search across Semble (titles and URLs), not just the user's own
 * library — results carry `inLibrary` so the UI can mark which are already
 * saved. Pages are 1-based.
 */
export async function searchSemble(
  query: string,
  page = 1,
  limit = 20,
  urlType?: UrlType,
): Promise<SearchPage> {
  const body = await unwrap(
    getClient().cards.searchCards({
      // `cardType` postdates the SDK types, so it's spread in untyped (same
      // loophole ts-rest leaves open at runtime). URL-only because the UI
      // renders URL cards; annotation hits would break the mapping below.
      query: {
        searchQuery: query.trim(),
        page,
        limit,
        urlType,
        ...({ cardType: "URL" } as object),
      },
    }),
  );
  return {
    urls: urlHits(body).map((u) => ({
      metadata: toMetadata(u.metadata),
      libraryCount: u.urlLibraryCount,
      inLibrary: u.urlInLibrary ?? false,
      connectionCount: u.urlConnectionCount ?? 0,
      isConnected: u.urlIsConnected ?? false,
    })),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

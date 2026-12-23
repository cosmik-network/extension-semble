import {
  toActivityCollection,
  type ActivityCollection,
  type CardWire,
  type CollectionWire,
} from "./activity";
import {
  passageQuote,
  type AnnotationCardWire,
  type AnnotationPassage,
  type PaginationWire,
} from "./annotations";
import { xrpcGet } from "./semble";

/** Whose saves a search covers: your own, or anyone's on Semble. */
export type SearchScope = "mine" | "everyone";

/** Which cards a search returns. */
export type TargetCardType = "ALL" | "URL" | "ANNOTATION";

/** A passage to connect to. */
export interface PassageTarget
  extends Pick<AnnotationPassage, "url" | "selectors"> {
  /** Your own card on it, when that's known. */
  cardId?: string;
}

/** The other end of a connection: a page, or a passage of one. */
export interface ConnectionTarget {
  url: string;
  title?: string;
  imageUrl?: string;
  /** Set when it's this passage rather than the whole page. */
  passage?: PassageTarget;
}

/** A card found by a search, links and annotations alike. */
export interface CardResult {
  id: string;
  target: ConnectionTarget;
}

export interface CardResultsPage {
  results: CardResult[];
  page: number;
  hasMore: boolean;
}

export interface CollectionResult {
  id: string;
  name: string;
  cardCount: number;
  authorHandle: string;
  /** Its page on Semble, which is what gets connected. */
  url: string;
}

export interface CollectionResultsPage {
  collections: CollectionResult[];
  page: number;
  hasMore: boolean;
}

/** A search hit: a page with its stats, or an annotation card. */
type SearchHitWire =
  | {
      cardType?: "URL";
      url: string;
      metadata: { title?: string; imageUrl?: string };
    }
  | (AnnotationCardWire & { cardType: "ANNOTATION" });

function toPassageResult(card: AnnotationCardWire, isMine: boolean): CardResult[] {
  // Without a quote there's no passage to find or save your own card on
  if (!passageQuote(card)) return [];
  return [
    {
      id: card.id,
      target: {
        url: card.url,
        passage: {
          url: card.url,
          selectors: card.selectors,
          cardId: isMine ? card.id : undefined,
        },
      },
    },
  ];
}

/** Your saved cards matching the query, or your most recent without one. */
async function searchMyCards(input: {
  query: string;
  cardType: TargetCardType;
  page: number;
  limit: number;
}): Promise<CardResultsPage> {
  const body = await xrpcGet<{ cards: CardWire[]; pagination: PaginationWire }>(
    "network.cosmik.card.listMine",
    {
      page: input.page,
      limit: input.limit,
      searchText: input.query || undefined,
      cardTypes: input.cardType === "ALL" ? "URL,ANNOTATION" : input.cardType,
    },
  );
  return {
    results: body.cards.flatMap((card) =>
      card.type === "ANNOTATION"
        ? toPassageResult(card, true)
        : [
            {
              id: card.url,
              target: {
                url: card.url,
                title: card.cardContent.title,
                imageUrl: card.cardContent.imageUrl,
              },
            },
          ],
    ),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** Cards anyone on Semble has saved that match the query. */
async function searchEveryonesCards(input: {
  query: string;
  cardType: TargetCardType;
  page: number;
  limit: number;
}): Promise<CardResultsPage> {
  const body = await xrpcGet<{
    results: SearchHitWire[];
    pagination: PaginationWire;
  }>("network.cosmik.card.search", {
    searchQuery: input.query,
    page: input.page,
    limit: input.limit,
    cardType: input.cardType,
  });
  return {
    results: body.results.flatMap((hit) =>
      hit.cardType === "ANNOTATION"
        ? // The latest card on the passage, not necessarily yours
          toPassageResult(hit, false)
        : [
            {
              id: hit.url,
              target: {
                url: hit.url,
                title: hit.metadata.title,
                imageUrl: hit.metadata.imageUrl,
              },
            },
          ],
    ),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** Cards to connect to. Pages are 1-based; "everyone" needs a query. */
export function searchTargetCards(input: {
  scope: SearchScope;
  query: string;
  cardType: TargetCardType;
  page: number;
  limit: number;
}): Promise<CardResultsPage> {
  return input.scope === "mine"
    ? searchMyCards(input)
    : searchEveryonesCards(input);
}

function toCollectionResult(
  wire: CollectionWire,
): CollectionResult | undefined {
  // Only a published collection has a page to connect
  if (!wire.uri) return undefined;
  const collection: ActivityCollection = toActivityCollection(wire);
  return {
    id: collection.id,
    name: collection.name,
    cardCount: collection.cardCount,
    authorHandle: wire.author.handle,
    url: collection.href,
  };
}

/** Collections to connect to, most recently updated first without a query. */
export async function searchTargetCollections(input: {
  scope: SearchScope;
  query: string;
  page: number;
  limit: number;
}): Promise<CollectionResultsPage> {
  const body = await xrpcGet<{
    collections: CollectionWire[];
    pagination: PaginationWire;
  }>(
    input.scope === "mine"
      ? "network.cosmik.collection.listMine"
      : "network.cosmik.collection.search",
    {
      searchText: input.query || undefined,
      page: input.page,
      limit: input.limit,
    },
  );
  return {
    collections: body.collections.flatMap((wire) => {
      const result = toCollectionResult(wire);
      return result ? [result] : [];
    }),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}

/** One of your collections by id, once it has a page to connect. */
export async function getTargetCollection(
  collectionId: string,
): Promise<CollectionResult> {
  const wire = await xrpcGet<CollectionWire>("network.cosmik.collection.get", {
    collectionId,
    limit: 1,
  });
  const result = toCollectionResult(wire);
  if (!result) throw new Error("The new collection has no page yet.");
  return result;
}

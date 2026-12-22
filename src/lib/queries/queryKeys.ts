import type {
  AnnotationConnectionDirection,
  AnnotationSortField,
  SortOrder,
} from "../annotations";
import type { SearchScope, TargetCardType } from "../connectionTargets";
import type { CollectionAccessType, UrlType } from "../library";

/**
 * Centralized query keys so queries and mutations agree on what to cache and
 * invalidate. Keys are hierarchical: invalidating `urlState.all` invalidates
 * every per-URL state query, etc.
 */
export const queryKeys = {
  profile: ["profile"] as const,
  userProfile: (id: string) => ["userProfile", id] as const,
  isFollowing: (userId: string) => ["isFollowing", userId] as const,
  collections: {
    all: ["collections"] as const,
    my: ["collections", "my"] as const,
    mySearch: (searchText: string) =>
      ["collections", "my", "search", searchText] as const,
    open: (identifier: string) => ["collections", "open", identifier] as const,
    search: (searchText: string, accessType?: CollectionAccessType) =>
      ["collections", "search", searchText, accessType ?? null] as const,
    /** Collections offered as a connection's other end. */
    targets: (scope: SearchScope, query: string) =>
      ["collections", "targets", scope, query] as const,
    // These live under `collections` so the mutations' `collections.all`
    // invalidations (card added/removed) refresh them too.
    forUrl: (url: string) => ["collections", "forUrl", url] as const,
    recommended: (url: string) => ["collections", "recommended", url] as const,
    preview: (collectionId: string) =>
      ["collections", "preview", collectionId] as const,
  },
  urlState: {
    all: ["urlState"] as const,
    byUrl: (url: string) => ["urlState", url] as const,
  },
  urlMetadata: {
    all: ["urlMetadata"] as const,
    byUrl: (url: string) => ["urlMetadata", url] as const,
  },
  urlStats: {
    all: ["urlStats"] as const,
    byUrl: (url: string) => ["urlStats", url] as const,
  },
  similarUrls: {
    all: ["similarUrls"] as const,
    byUrl: (url: string, urlType?: UrlType) =>
      ["similarUrls", url, urlType ?? null] as const,
  },
  search: {
    all: ["search"] as const,
    byQuery: (query: string, urlType?: UrlType) =>
      ["search", query, urlType ?? null] as const,
    /** Cards offered as a connection's other end. */
    targetCards: (
      scope: SearchScope,
      cardType: TargetCardType,
      query: string,
    ) => ["search", "targets", scope, cardType, query] as const,
  },
  connections: {
    all: ["connections"] as const,
    byUrl: (url: string) => ["connections", url] as const,
  },
  savers: {
    all: ["savers"] as const,
    byUrl: (url: string) => ["savers", url] as const,
  },
  notes: {
    all: ["notes"] as const,
    byUrl: (url: string) => ["notes", url] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: ["notifications", "list"] as const,
    unreadCount: ["notifications", "unreadCount"] as const,
  },
  annotations: {
    all: ["annotations"] as const,
    // Prefix-matches every sort/filter, so `forUrl(url)` alone refreshes them
    // all. Author-filtered lists key separately from unfiltered ones.
    forUrl: (
      url: string,
      sort?: {
        sortBy: AnnotationSortField;
        sortOrder: SortOrder;
        authorIds?: string[];
      },
    ) =>
      sort
        ? ([
            "annotations",
            "forUrl",
            url,
            sort.sortBy,
            sort.sortOrder,
            sort.authorIds ?? null,
          ] as const)
        : (["annotations", "forUrl", url] as const),
    /** Every passage on a URL (or just one author's), unpaged. */
    allForUrl: (url: string, authorId?: string) =>
      ["annotations", "forUrl", url, "all", authorId ?? null] as const,
    libraryStatus: (url: string, exact: string) =>
      ["annotations", "libraryStatus", url, exact] as const,
    // Lookups are keyed by whichever identity resolved them (cid, or the
    // url + exact pair) so the two modes cache separately.
    lookup: (cid: string | null, url: string | null, exact: string | null) =>
      ["annotations", "lookup", cid, url, exact] as const,
    notes: (url: string, exact: string) =>
      ["annotations", "notes", url, exact] as const,
    savers: (url: string, exact: string) =>
      ["annotations", "savers", url, exact] as const,
    collections: (url: string, exact: string) =>
      ["annotations", "collections", url, exact] as const,
    connections: (
      url: string,
      exact: string,
      direction: AnnotationConnectionDirection,
    ) => ["annotations", "connections", url, exact, direction] as const,
  },
};

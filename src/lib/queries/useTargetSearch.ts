import { useInfiniteQuery } from "@tanstack/react-query";
import {
  searchTargetCards,
  searchTargetCollections,
  type SearchScope,
  type TargetCardType,
} from "../connectionTargets";
import { hasApiKey } from "../semble";
import { queryKeys } from "./queryKeys";

const CARDS_PAGE_SIZE = 8;
const COLLECTIONS_PAGE_SIZE = 15;

/** Everyone's aren't listed until there's something to look for. */
const canSearch = (scope: SearchScope, query: string) =>
  scope === "mine" || !!query;

/** Drops repeats: an item can land on two pages if the list shifts. */
function uniqueById<T extends { id: string }>(items: T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

/**
 * Cards to connect to: your own, recent first until there's a query, or
 * anyone's that match it. Pass an already-debounced `query`.
 */
export function useTargetCardSearch(input: {
  scope: SearchScope;
  query: string;
  cardType: TargetCardType;
  enabled: boolean;
}) {
  const { scope, query, cardType } = input;
  const search = useInfiniteQuery({
    queryKey: queryKeys.search.targetCards(scope, cardType, query),
    queryFn: ({ pageParam }) =>
      searchTargetCards({
        scope,
        query,
        cardType,
        page: pageParam,
        limit: CARDS_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: input.enabled && hasApiKey() && canSearch(scope, query),
    // Only while typing, so one filter's results never show under another
    placeholderData: (previous, previousQuery) =>
      canSearch(scope, query) &&
      previousQuery?.queryKey[2] === scope &&
      previousQuery.queryKey[3] === cardType
        ? previous
        : undefined,
  });
  return {
    ...search,
    results: uniqueById(search.data?.pages.flatMap((page) => page.results) ?? []),
  };
}

/** Collections to connect to, scoped like {@link useTargetCardSearch}. */
export function useTargetCollectionSearch(input: {
  scope: SearchScope;
  query: string;
  enabled: boolean;
}) {
  const { scope, query } = input;
  const search = useInfiniteQuery({
    queryKey: queryKeys.collections.targets(scope, query),
    queryFn: ({ pageParam }) =>
      searchTargetCollections({
        scope,
        query,
        page: pageParam,
        limit: COLLECTIONS_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: input.enabled && hasApiKey() && canSearch(scope, query),
    placeholderData: (previous, previousQuery) =>
      canSearch(scope, query) && previousQuery?.queryKey[2] === scope
        ? previous
        : undefined,
  });
  return {
    ...search,
    results: uniqueById(
      search.data?.pages.flatMap((page) => page.collections) ?? [],
    ),
  };
}

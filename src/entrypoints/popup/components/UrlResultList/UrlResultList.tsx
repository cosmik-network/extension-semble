import type { SimilarUrl } from "../../../../lib/library";
import { useCardDrawers } from "../CardDrawers";
import type { EmptyStateProps } from "../EmptyState";
import { InfiniteList } from "../InfiniteList";
import { RelatedItem, RelatedItemSkeleton } from "../RelatedItem";

/** Structural subset of an infinite-query result of URL pages. */
interface UrlInfiniteQuery {
  data?: { pages: { urls: SimilarUrl[] }[] };
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}

interface UrlResultListProps {
  query: UrlInfiniteQuery;
  /** Shown when the query succeeds with no results. */
  empty: EmptyStateProps;
  /** The page the results are for, which Connect links them to. */
  currentUrl?: string;
}

/**
 * Infinite-scrolling list of URL results shared by the Related and Search tabs.
 * A thin wrapper over {@link InfiniteList} that renders each result as a
 * {@link RelatedItem}, with one set of drawers to save or connect any of them.
 */
export function UrlResultList(props: UrlResultListProps) {
  const { actions, drawers } = useCardDrawers(props.currentUrl);

  return (
    <>
      <InfiniteList
        query={props.query}
        getItems={(page) => page.urls}
        getKey={(item) => item.metadata.url}
        renderItem={(item) => <RelatedItem item={item} actions={actions} />}
        renderSkeleton={() => <RelatedItemSkeleton />}
        empty={props.empty}
      />
      {drawers}
    </>
  );
}

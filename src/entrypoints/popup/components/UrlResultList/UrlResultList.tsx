import type { SimilarUrl } from "../../../../lib/library";
import type { EmptyStateProps } from "../EmptyState";
import { InfiniteList } from "../InfiniteList";
import { RelatedItem, RelatedItemSkeleton } from "../RelatedItem";
import { useSaveDrawer } from "../SaveUrlDrawer";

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
}

/**
 * Infinite-scrolling list of URL results shared by the Related and Search tabs.
 * A thin wrapper over {@link InfiniteList} that renders each result as a
 * {@link RelatedItem}, with one drawer to save or edit any of them.
 */
export function UrlResultList(props: UrlResultListProps) {
  const saveDrawer = useSaveDrawer();

  return (
    <>
      <InfiniteList
        query={props.query}
        getItems={(page) => page.urls}
        getKey={(item) => item.metadata.url}
        renderItem={(item) => (
          <RelatedItem item={item} onSave={() => saveDrawer.open(item)} />
        )}
        renderSkeleton={() => <RelatedItemSkeleton />}
        empty={props.empty}
      />
      {saveDrawer.drawer}
    </>
  );
}

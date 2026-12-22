import { Fragment, useEffect, type ReactNode } from "react";
import {
  Alert,
  Button,
  Loader,
  ScrollArea,
  Skeleton,
  Stack,
} from "@mantine/core";
import { describeError } from "../../../../lib/errors";
import { useScrollFade } from "../../hooks/useScrollFade";
import { EmptyState, type EmptyStateProps } from "../EmptyState";

/** Load the next page when scrolled within this many px of the end. */
const NEXT_PAGE_SCROLL_MARGIN = 200;

/** Structural subset of a TanStack infinite-query result over pages of `P`. */
interface InfiniteListQuery<P> {
  data?: { pages: P[] };
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}

interface InfiniteListProps<P, T> {
  query: InfiniteListQuery<P>;
  /** Extracts the items from a page. */
  getItems: (page: P) => T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Shown when the query succeeds with no results. */
  empty: EmptyStateProps;
  /** Placeholder row rendered while pending (defaults to a plain Skeleton). */
  renderSkeleton?: () => ReactNode;
  skeletonCount?: number;
}

/**
 * Infinite-scrolling list shell: handles the pending/error/empty/results states,
 * edge fade, and near-bottom paging — leaving item extraction and rendering to
 * the caller. Shared by the URL tabs (Related, Search) and the Connections tab.
 */
export function InfiniteList<P, T>(props: InfiniteListProps<P, T>) {
  const { data, isPending, isError, error, hasNextPage, isFetchingNextPage } =
    props.query;
  const { viewportRef, setViewport, maskImage, updateFade } = useScrollFade();
  const skeletonCount = props.skeletonCount ?? 7;

  // The API can drop every item of a page and still have more pages. There's
  // nothing to scroll then, so keep going until something turns up.
  const items = data?.pages.flatMap(props.getItems) ?? [];
  const isSkippingEmpty = items.length === 0 && hasNextPage;
  const { fetchNextPage, isFetching } = props.query;
  useEffect(() => {
    if (isSkippingEmpty && !isFetching && !isError) void fetchNextPage();
  }, [isSkippingEmpty, isFetching, isError, fetchNextPage]);

  function handleScrollPositionChange() {
    updateFade();
    const el = viewportRef.current;
    if (!el) return;
    const nearBottom =
      el.scrollTop + el.clientHeight >=
      el.scrollHeight - NEXT_PAGE_SCROLL_MARGIN;
    if (nearBottom && hasNextPage && !isFetchingNextPage) {
      void props.query.fetchNextPage();
    }
  }

  if (isPending || (isSkippingEmpty && !isError)) {
    return (
      <Stack gap="xxs">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <Fragment key={i}>
            {props.renderSkeleton ? (
              props.renderSkeleton()
            ) : (
              <Skeleton height={60} radius="lg" />
            )}
          </Fragment>
        ))}
      </Stack>
    );
  }

  if (isError) {
    // Undefined for a scope-missing rejection — the reconnect notice at the top
    // of the UI owns it, so only Retry renders.
    const errorText = describeError(error);
    return (
      <Stack gap="xs">
        {errorText && (
          <Alert color="red" variant="light">
            {errorText}
          </Alert>
        )}
        <Button
          radius="md"
          variant="light"
          color="gray"
          loading={props.query.isFetching}
          onClick={() => void props.query.refetch()}
        >
          Retry
        </Button>
      </Stack>
    );
  }

  if (items.length === 0) {
    return <EmptyState {...props.empty} />;
  }

  return (
    <ScrollArea
      type="auto"
      style={{ flex: 1, minHeight: 0 }}
      viewportRef={setViewport}
      onScrollPositionChange={handleScrollPositionChange}
      styles={{
        viewport: maskImage
          ? { maskImage, WebkitMaskImage: maskImage }
          : undefined,
      }}
    >
      <Stack gap="xxs">
        {items.map((item) => (
          <Fragment key={props.getKey(item)}>{props.renderItem(item)}</Fragment>
        ))}
        {isFetchingNextPage && (
          <Loader size="sm" color="gray" mx="auto" my="sm" />
        )}
      </Stack>
    </ScrollArea>
  );
}

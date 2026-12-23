import { Fragment, useEffect, type ReactNode } from "react";
import {
  Alert,
  Button,
  Group,
  Loader,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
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
  isFetchNextPageError?: boolean;
  fetchNextPage: () => Promise<unknown>;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}

/** Whether the end is in reach. Never while hidden, when it has no height. */
function isNearEnd(el: HTMLElement): boolean {
  return (
    el.clientHeight > 0 &&
    el.scrollTop + el.clientHeight >= el.scrollHeight - NEXT_PAGE_SCROLL_MARGIN
  );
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

  // Pages go by offset, so a new item pushes one already shown onto the next
  const byKey = new Map<string, T>();
  for (const item of data?.pages.flatMap(props.getItems) ?? []) {
    const key = props.getKey(item);
    if (!byKey.has(key)) byKey.set(key, item);
  }
  const items = [...byKey];
  const itemCount = items.length;
  const isSkippingEmpty = itemCount === 0 && hasNextPage;

  // The API can drop some or all of a page's items and still have more pages.
  // With too few to scroll, keep going until the list fills up.
  const { fetchNextPage, isFetching, isFetchNextPageError } = props.query;
  const canFill = hasNextPage && !isFetching && !isError;
  useEffect(() => {
    if (!canFill) return;
    if (itemCount === 0) {
      void fetchNextPage();
      return;
    }
    const el = viewportRef.current;
    if (!el) return;
    // Measures at once, then again when the panel is resized or shown
    const observer = new ResizeObserver(() => {
      if (isNearEnd(el)) void fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [canFill, itemCount, fetchNextPage, viewportRef]);

  function handleScrollPositionChange() {
    updateFade();
    const el = viewportRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    // After a failure, its Retry asks again rather than every scroll
    if (isNearEnd(el) && !isFetchNextPageError) void fetchNextPage();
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

  if (isError && itemCount === 0) {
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

  if (itemCount === 0) {
    return <EmptyState {...props.empty} />;
  }

  // The rows stay when a refresh or the next page fails, with a line about it
  const failure = isError && (
    <Group gap="xs" justify="center" wrap="nowrap" py={4} flex="none">
      <Text fz="xs" c="red" role="alert">
        {isFetchNextPageError ? "Couldn't load more." : "Couldn't refresh."}
      </Text>
      <Button
        size="compact-xs"
        variant="light"
        color="gray"
        loading={isFetching}
        onClick={() =>
          void (isFetchNextPageError ? fetchNextPage() : props.query.refetch())
        }
      >
        Retry
      </Button>
    </Group>
  );

  return (
    <>
      {!isFetchNextPageError && failure}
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
          {items.map(([key, item]) => (
            <Fragment key={key}>{props.renderItem(item)}</Fragment>
          ))}
          {isFetchingNextPage && (
            <Loader size="sm" color="gray" mx="auto" my="sm" />
          )}
          {isFetchNextPageError && failure}
        </Stack>
      </ScrollArea>
    </>
  );
}

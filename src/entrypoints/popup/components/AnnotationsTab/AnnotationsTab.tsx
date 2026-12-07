import { Stack } from "@mantine/core";
import { useState } from "react";
import { FiEdit3 } from "react-icons/fi";
import { useAnnotationsForUrl } from "../../../../lib/queries";
import {
  AnnotationSort,
  ANNOTATION_SORTS,
  type AnnotationSortKey,
} from "../AnnotationSort";
import { InfiniteList } from "../InfiniteList";
import { AnnotationCard } from "../AnnotationCard";
import { ErrorBoundary } from "../ErrorBoundary";

/**
 * Infinite list of annotated passages on the current page — one entry per
 * unique passage, not per card. Fetches lazily the first time its tab becomes
 * active, then loads further pages as the list is scrolled. Sortable by the
 * endpoint's fields; each sort caches separately, so switching back is instant.
 */
export function AnnotationsTab(props: { url: string; active: boolean }) {
  const [sort, setSort] = useState<AnnotationSortKey>("newest");
  const { sortBy, sortOrder } = ANNOTATION_SORTS.find(
    (option) => option.key === sort,
  )!;
  const query = useAnnotationsForUrl(props.url, {
    enabled: props.active,
    sortBy,
    sortOrder,
  });
  // Nothing to order on an empty page
  const isEmpty = query.data?.pages[0]?.annotations.length === 0;

  return (
    <Stack gap="xs" h="100%">
      {!isEmpty && <AnnotationSort value={sort} onChange={setSort} />}
      <InfiniteList
        query={query}
        getItems={(page) => page.annotations}
        getKey={(item) => item.id}
        renderItem={(item) => (
          // One malformed passage drops its own card, not the whole popup
          <ErrorBoundary fallback={null}>
            <AnnotationCard annotation={item} />
          </ErrorBoundary>
        )}
        emptyMessage="No annotations on this page yet — highlight text to add one"
        emptyIcon={FiEdit3}
      />
    </Stack>
  );
}

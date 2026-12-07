import { Stack } from "@mantine/core";
import { FiEdit3 } from "react-icons/fi";
import { useAnnotationsForUrl } from "../../../../lib/queries";
import { InfiniteList } from "../InfiniteList";
import { AnnotationCard } from "../AnnotationCard";
import { ErrorBoundary } from "../ErrorBoundary";

/**
 * Infinite list of annotated passages on the current page — one entry per
 * unique passage, not per card. Fetches lazily the first time its tab becomes
 * active, then loads further pages as the list is scrolled.
 */
export function AnnotationsTab(props: { url: string; active: boolean }) {
  const query = useAnnotationsForUrl(props.url, { enabled: props.active });

  return (
    <Stack gap="xs" h="100%">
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

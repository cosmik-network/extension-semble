import { Group, Stack } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import { FiEdit3 } from "react-icons/fi";
import { useAnnotationsForUrl, useMyProfile } from "../../../../lib/queries";
import {
  AnnotationSort,
  ANNOTATION_SORTS,
  type AnnotationSortKey,
} from "../AnnotationSort";
import {
  AnnotationAuthorFilter,
  type AnnotationAuthorScope,
} from "../AnnotationAuthorFilter";
import { InfiniteList } from "../InfiniteList";
import { AnnotationCard } from "../AnnotationCard";
import { ErrorBoundary } from "../ErrorBoundary";

/**
 * Infinite list of annotated passages on the current page — one entry per
 * unique passage, not per card. Fetches lazily the first time its tab becomes
 * active, then loads further pages as the list is scrolled. A toolbar filters
 * by author (everyone, or just the signed-in user) and sorts by the endpoint's
 * fields; each combination caches separately, so switching back is instant.
 */
export function AnnotationsTab(props: {
  url: string;
  active: boolean;
  /** A passage to scroll to and light up, asked for at `focusAt` */
  focusCid?: string;
  focusAt?: number;
}) {
  const [sort, setSort] = useState<AnnotationSortKey>("newest");
  const [author, setAuthor] = useState<AnnotationAuthorScope>("everyone");
  const myId = useMyProfile().data?.id;
  const { sortBy, sortOrder } = ANNOTATION_SORTS.find(
    (option) => option.key === sort,
  )!;
  const mine = author === "mine" && !!myId;
  const query = useAnnotationsForUrl(props.url, {
    enabled: props.active,
    sortBy,
    sortOrder,
    authorIds: mine ? [myId] : undefined,
  });
  // An unfiltered empty page has nothing to filter or order; a filtered one
  // keeps the toolbar so the user can switch back to everyone.
  // A page click on a highlight: show everyone's annotations, then scroll to
  // the passage once its card is in the list
  const [flashCid, setFlashCid] = useState<string | null>(null);
  const handledAt = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (props.focusAt !== undefined) setAuthor("everyone");
  }, [props.focusAt]);
  const loaded = query.data?.pages.length;
  useEffect(() => {
    if (!props.focusCid || props.focusAt === handledAt.current) return;
    if (!props.active || author !== "everyone") return;
    const card = [
      ...document.querySelectorAll<HTMLElement>("[data-passage-cid]"),
    ].find((element) => element.dataset.passageCid === props.focusCid);
    if (!card) return;
    handledAt.current = props.focusAt;
    card.scrollIntoView({ block: "center", behavior: "smooth" });
    setFlashCid(props.focusCid);
    const timeout = window.setTimeout(() => setFlashCid(null), 1800);
    return () => clearTimeout(timeout);
  }, [props.focusCid, props.focusAt, props.active, author, loaded]);

  const isEmpty = query.data?.pages[0]?.annotations.length === 0;
  const showToolbar = !isEmpty || mine;

  return (
    <Stack gap="xs" h="100%">
      {showToolbar && (
        // Must not flex-shrink, or overflowing content (e.g. skeletons)
        // collapses it. Wraps rather than clipping when labels grow.
        <Group
          justify="space-between"
          gap="xs"
          style={{ flexShrink: 0, rowGap: "var(--mantine-spacing-xxs)" }}
        >
          <AnnotationAuthorFilter
            value={author}
            onChange={setAuthor}
            mineDisabled={!myId}
          />
          <AnnotationSort value={sort} onChange={setSort} />
        </Group>
      )}
      <InfiniteList
        // Remount per filter so the list's scroll position starts at the top.
        key={author}
        query={query}
        getItems={(page) => page.annotations}
        getKey={(item) => item.id}
        renderItem={(item) => (
          // One malformed passage drops its own card, not the whole popup
          <ErrorBoundary fallback={null}>
            <AnnotationCard annotation={item} flash={item.cid === flashCid} />
          </ErrorBoundary>
        )}
        emptyMessage={
          mine
            ? "You haven't annotated this page yet — highlight text to add one"
            : "No annotations on this page yet — highlight text to add one"
        }
        emptyIcon={FiEdit3}
      />
    </Stack>
  );
}

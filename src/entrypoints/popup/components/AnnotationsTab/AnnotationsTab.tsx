import { Group, Stack } from "@mantine/core";
import { useState } from "react";
import { FiEdit3 } from "react-icons/fi";
import { requestAnnotationAccess } from "../../../../lib/annotationAccess";
import type { AnnotationPassage } from "../../../../lib/annotations";
import {
  blockedSitesStore,
  isBlockedSite,
  selectionToolbarStore,
} from "../../../../lib/annotationSettings";
import { useAnnotationAccess, useStoredValue } from "../../../../lib/hooks";
import { useMyProfile, usePageAnnotations } from "../../../../lib/queries";
import { isSembleWebUrl } from "../../../../lib/sembleWeb";
import { showPassageOnPage } from "../../../../lib/showPassage";
import {
  AnnotationSort,
  ANNOTATION_SORTS,
  type AnnotationSortKey,
} from "../AnnotationSort";
import {
  AnnotationAuthorFilter,
  type AnnotationAuthorScope,
} from "../AnnotationAuthorFilter";
import { AnnotationDetails, PanelView } from "../AnnotationDetails";
import type { EmptyStateProps } from "../EmptyState";
import { InfiniteList } from "../InfiniteList";
import { AnnotationCard } from "../AnnotationCard";
import { ErrorBoundary } from "../ErrorBoundary";

function sortPassages(passages: AnnotationPassage[], key: AnnotationSortKey) {
  const { sortBy, sortOrder } = ANNOTATION_SORTS.find(
    (option) => option.key === key,
  )!;
  const direction = sortOrder === "asc" ? 1 : -1;
  return [...passages].sort((a, b) => {
    const order =
      sortBy === "libraryCount"
        ? a.libraryCount - b.libraryCount
        : Date.parse(a[sortBy]) - Date.parse(b[sortBy]);
    return order * direction;
  });
}

const NO_SITES: string[] = [];

/** How to add the page's first annotation, or why it can't have one. */
function useAddHint(
  url: string,
): Pick<EmptyStateProps, "description" | "action"> {
  const hasAccess = useAnnotationAccess();
  const [sites] = useStoredValue(blockedSitesStore, NO_SITES);
  const [hasToolbar] = useStoredValue(selectionToolbarStore, true);

  if (isSembleWebUrl(url)) {
    return { description: "You can't add annotations on Semble's own site." };
  }
  if (isBlockedSite(url, sites)) {
    return {
      description:
        "Semble is turned off on this site. You can change that in Settings.",
    };
  }
  if (hasAccess === false) {
    return {
      description: "Turn on annotations to add the first one.",
      action: {
        label: "Turn on annotations",
        // Straight from the click: the browser only prompts during the gesture
        onClick: () => void requestAnnotationAccess().catch(() => {}),
      },
    };
  }
  return {
    description: hasToolbar
      ? "Select text on the page to add the first one."
      : "Select text on the page, then right-click and choose Annotate selection.",
  };
}

interface View {
  /** A clicked highlight's overlapping passages */
  groupCids: string[] | null;
  openCid: string | null;
}

/**
 * The page's annotated passages, or one of them. All are fetched at once, so
 * a clicked highlight is always found; filtering and sorting happen here.
 */
export function AnnotationsTab(props: {
  url: string;
  active: boolean;
  /** A clicked highlight's passages, to open on */
  focusCids?: string[];
  /** When it was clicked: the same one can be clicked twice */
  focusAt?: number;
}) {
  const [sort, setSort] = useState<AnnotationSortKey>("newest");
  const [author, setAuthor] = useState<AnnotationAuthorScope>("all");
  const [view, setView] = useState<View>({ groupCids: null, openCid: null });
  // Focused when the list comes back
  const [lastCid, setLastCid] = useState<string | null>(null);

  const addHint = useAddHint(props.url);
  const myId = useMyProfile().data?.id;
  const all = usePageAnnotations(props.url, { enabled: props.active });
  const mine = usePageAnnotations(props.url, {
    authorId: myId,
    enabled: props.active && !!myId,
  });

  const { focusCids, focusAt } = props;
  const [handledFocusAt, setHandledFocusAt] = useState<number>();
  if (focusAt !== undefined && focusAt !== handledFocusAt) {
    setHandledFocusAt(focusAt);
    if (focusCids?.length) {
      const isOverlap = focusCids.length > 1;
      setAuthor("all");
      setLastCid(null);
      setView({
        groupCids: isOverlap ? focusCids : null,
        openCid: isOverlap ? null : focusCids[0]!,
      });
    }
  }

  // Asked for by author, since each passage's own card list is capped
  const myCids = new Set(mine.data?.map((passage) => passage.cid));
  const isMine = (passage: AnnotationPassage) => myCids.has(passage.cid);

  const open = (passage: AnnotationPassage) => {
    setLastCid(passage.cid);
    setView((current) => ({ ...current, openCid: passage.cid }));
    // Best effort: only the Show on page button says when it can't
    void showPassageOnPage(passage, isMine(passage), props.url);
  };

  const renderCard = (item: AnnotationPassage) => (
    // One malformed passage drops its own card, not the whole popup
    <ErrorBoundary key={item.cid} fallback={null}>
      <AnnotationCard
        annotation={item}
        myId={myId}
        isMine={isMine(item)}
        autoFocus={item.cid === lastCid}
        onOpen={() => open(item)}
      />
    </ErrorBoundary>
  );

  // Either can be gone (its annotations removed, or another page showing),
  // which falls through to the list
  const openPassage = all.data?.find((item) => item.cid === view.openCid);
  const group = all.data?.filter((item) => view.groupCids?.includes(item.cid));

  if (openPassage) {
    return (
      <AnnotationDetails
        key={openPassage.cid}
        passage={openPassage}
        pageUrl={props.url}
        myId={myId}
        isMine={isMine(openPassage)}
        onBack={() => {
          setLastCid(openPassage.cid);
          setView((current) => ({ ...current, openCid: null }));
        }}
      />
    );
  }

  if (group && group.length > 1) {
    return (
      <PanelView
        title={`${group.length} overlapping passages`}
        backLabel="Back to all annotations"
        onBack={() => setView({ groupCids: null, openCid: null })}
      >
        <Stack gap="xxs">{group.map(renderCard)}</Stack>
      </PanelView>
    );
  }

  const query = author === "all" || !all.isSuccess ? all : mine;
  const shown = sortPassages(
    (all.data ?? []).filter((passage) => {
      if (author === "mine") return isMine(passage);
      if (author === "others") {
        return passage.libraryCount > (isMine(passage) ? 1 : 0);
      }
      return true;
    }),
    sort,
  );

  return (
    <Stack gap="xs" h="100%">
      {all.data?.length !== 0 && (
        // Must not flex-shrink, or overflowing content (e.g. skeletons)
        // collapses it. Wraps rather than clipping when labels grow.
        <Group
          justify="space-between"
          gap="xs"
          style={{ flexShrink: 0, rowGap: "var(--mantine-spacing-xxs)" }}
        >
          <AnnotationAuthorFilter
            value={author}
            onChange={(value) => {
              setLastCid(null);
              setAuthor(value);
            }}
            disabled={!myId}
          />
          <AnnotationSort
            value={sort}
            onChange={(value) => {
              setLastCid(null);
              setSort(value);
            }}
          />
        </Group>
      )}
      <InfiniteList
        // Remount per filter and sort so the list starts at the top
        key={`${author}:${sort}`}
        query={{
          data: all.data && { pages: [shown] },
          isPending: query.isPending,
          isError: query.isError && !query.data,
          error: query.error,
          hasNextPage: false,
          isFetchingNextPage: false,
          fetchNextPage: () => Promise.resolve(),
          isFetching: query.isFetching,
          refetch: query.refetch,
        }}
        getItems={(page) => page}
        getKey={(item) => item.cid}
        renderItem={renderCard}
        empty={
          all.data?.length
            ? {
                icon: FiEdit3,
                message:
                  author === "mine"
                    ? "You haven't annotated this page yet"
                    : "No one else has annotated this page yet",
                action: {
                  label: "Show all annotations",
                  onClick: () => setAuthor("all"),
                },
              }
            : {
                icon: FiEdit3,
                message: "No annotations on this page yet",
                ...addHint,
              }
        }
      />
    </Stack>
  );
}

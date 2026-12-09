import { useEffect, useEffectEvent, useState } from "react";
import type { AnnotationPassage } from "../../../lib/annotations";
import type { AnnotationVisibility } from "../../../lib/annotationSettings";
import {
  groupAnnotations,
  type AnnotationGroup,
} from "../lib/annotationGroups";
import { buildTextIndex, toRange } from "../lib/textIndex";

/** A group anchored in the live page. */
export interface Stroke {
  group: AnnotationGroup;
  range: Range;
}

/** How often, at most, page changes re-anchor the strokes. */
const REANCHOR_MS = 500;

const sameRange = (a: Range, b: Range) =>
  a.startContainer === b.startContainer &&
  a.startOffset === b.startOffset &&
  a.endContainer === b.endContainer &&
  a.endOffset === b.endOffset;

/** Same groups over the same text, so nothing on screen would change. */
function isSameAnchoring(a: Stroke[], b: Stroke[]): boolean {
  return (
    a.length === b.length &&
    a.every((stroke, i) => {
      const other = b[i];
      return (
        !!other &&
        stroke.group.id === other.group.id &&
        stroke.group.isMine === other.group.isMine &&
        // Query results share structure, so unchanged passages are the
        // same objects
        stroke.group.passages.length === other.group.passages.length &&
        stroke.group.passages.every(
          (item, j) =>
            item.passage === other.group.passages[j]?.passage &&
            item.myCardId === other.group.passages[j]?.myCardId,
        ) &&
        sameRange(stroke.range, other.range)
      );
    })
  );
}

/**
 * Anchors the page's passages and merges overlaps into strokes, again
 * whenever the page's text changes (content loading in, single-page apps
 * swapping views), at most every {@link REANCHOR_MS}.
 */
export function usePageStrokes(props: {
  passages: AnnotationPassage[] | undefined;
  myCards: ReadonlyMap<string, string>;
  visibility: AnnotationVisibility;
}): Stroke[] {
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  const anchor = useEffectEvent(() => {
    if (!props.passages?.length) {
      setStrokes([]);
      return;
    }
    const index = buildTextIndex();
    const groups = groupAnnotations(
      index,
      props.passages,
      props.myCards,
      props.visibility,
    );
    const next = groups.map((group) => ({
      group,
      range: toRange(index, group.start, group.end),
    }));
    // A busy page re-anchors often; only a real change re-renders
    setStrokes((current) => (isSameAnchoring(current, next) ? current : next));
  });

  useEffect(() => {
    anchor();
  }, [props.passages, props.myCards, props.visibility]);

  const hasPassages = !!props.passages?.length;
  useEffect(() => {
    const root = document.body;
    if (!hasPassages || !root) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    // Throttled, not debounced: a page that never stops changing (a ticker,
    // a clock) would otherwise never re-anchor
    const observer = new MutationObserver(() => {
      timeout ??= setTimeout(() => {
        timeout = undefined;
        anchor();
      }, REANCHOR_MS);
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, [hasPassages]);

  return strokes;
}

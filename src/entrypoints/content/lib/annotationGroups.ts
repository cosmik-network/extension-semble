import type { AnnotationPassage } from "../../../lib/annotations";
import type { AnnotationVisibility } from "../../../lib/annotationSettings";
import { anchorTextQuote, type TextIndex } from "./textIndex";

/**
 * Overlapping passages merged into strokes, as in the web app's reader
 * (annotationGroups.ts): yellow where you're one of the annotators, blue
 * where only other people are.
 */

export interface AnchoredPassage {
  passage: AnnotationPassage;
  start: number;
  end: number;
  /** The viewer's card on this passage */
  myCardId?: string;
}

/** Overlapping passages merged into one stroke */
export interface AnnotationGroup {
  id: string;
  start: number;
  end: number;
  passages: AnchoredPassage[];
  isMine: boolean;
  /** Annotations across every passage */
  count: number;
}

export const passageQuote = (passage: AnnotationPassage) =>
  passage.selectors.find((s) => s.type === "TextQuoteSelector")?.exact ?? "";

/**
 * `myCards` maps each passage the viewer annotated (by cid) to their card:
 * a passage's own card list is a capped preview, which can leave theirs out.
 * Passages not found on the page are dropped; the popup still lists them.
 */
export function groupAnnotations(
  index: TextIndex,
  passages: AnnotationPassage[],
  myCards: ReadonlyMap<string, string>,
  visibility: AnnotationVisibility,
): AnnotationGroup[] {
  const anchored: AnchoredPassage[] = [];
  for (const passage of passages) {
    const selector = passage.selectors.find(
      (s) => s.type === "TextQuoteSelector",
    );
    if (!selector) continue;
    const ownCardId = myCards.get(passage.cid);
    const hasOthers = passage.libraryCount > (ownCardId ? 1 : 0);
    const showMine = !!ownCardId && visibility.mine;
    if (!showMine && !(hasOthers && visibility.others)) continue;
    const match = anchorTextQuote(index, selector);
    if (!match) continue;
    // With yours hidden, a shared passage shows as others' only
    anchored.push({
      passage,
      ...match,
      myCardId: showMine ? ownCardId : undefined,
    });
  }

  anchored.sort((a, b) => a.start - b.start || a.end - b.end);

  const groups: AnnotationGroup[] = [];
  for (const item of anchored) {
    const last = groups.at(-1);
    if (last && item.start < last.end) {
      last.end = Math.max(last.end, item.end);
      last.passages.push(item);
      last.isMine ||= !!item.myCardId;
      last.count += item.passage.libraryCount;
      last.id += `+${item.passage.cid}`;
    } else {
      groups.push({
        id: item.passage.cid,
        start: item.start,
        end: item.end,
        passages: [item],
        isMine: !!item.myCardId,
        count: item.passage.libraryCount,
      });
    }
  }
  return groups;
}

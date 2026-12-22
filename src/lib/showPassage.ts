import { browser } from "wxt/browser";
import { hasAnnotationAccess } from "./annotationAccess";
import {
  SHOW_PASSAGE_MESSAGE,
  type ShowPassageMessage,
  type ShowPassageResponse,
} from "./annotationFlow";
import type { AnnotationPassage } from "./annotations";
import {
  annotationVisibilityStore,
  blockedSitesStore,
  isBlockedSite,
} from "./annotationSettings";
import { isSembleWebUrl } from "./sembleWeb";

/** Why a passage couldn't be shown on its page. */
export type ShowPassageFailure =
  /** The active tab isn't the page the panel is showing */
  | "other-page"
  /** Semble's own site, which the page script stays out of */
  | "semble"
  /** Annotations are off: no site access */
  | "off"
  /** The site or page is one Semble is turned off on */
  | "blocked"
  /** Annotations like it are hidden on pages in settings */
  | "hidden"
  /** No content script answered */
  | "unreachable"
  /** The page never loaded the passage, e.g. it was added since */
  | "not-loaded"
  /** The page doesn't have the passage's text */
  | "missing";

/** Whether both are the same page, wherever on it they point. */
function isSamePage(a: string | undefined, b: string): boolean {
  return a?.split("#")[0] === b.split("#")[0];
}

/**
 * Scrolls the active tab to the passage and flashes it. Resolves to what
 * stopped it, or undefined once it's shown. `pageUrl` is the page the panel
 * is showing, which the active tab can have moved on from.
 */
export async function showPassageOnPage(
  passage: AnnotationPassage,
  isMine: boolean,
  pageUrl: string,
): Promise<ShowPassageFailure | undefined> {
  try {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.id === undefined) return "unreachable";
    const message: ShowPassageMessage = {
      type: SHOW_PASSAGE_MESSAGE,
      cid: passage.cid,
    };
    const response = await browser.tabs
      .sendMessage(tab.id, message)
      .then(
        (reply: ShowPassageResponse | undefined) =>
          reply ?? { shown: false, known: false },
        () => undefined,
      );
    if (response?.shown) return undefined;

    if (!isSamePage(tab.url, pageUrl)) return "other-page";
    if (isSembleWebUrl(tab.url)) return "semble";
    if (!(await hasAnnotationAccess())) return "off";
    if (isBlockedSite(tab.url, await blockedSitesStore().getValue())) {
      return "blocked";
    }
    // The same rule the page draws by (see groupAnnotations)
    const visibility = await annotationVisibilityStore().getValue();
    const hasOthers = passage.libraryCount > (isMine ? 1 : 0);
    const isVisible =
      (isMine && visibility.mine) || (hasOthers && visibility.others);
    if (!isVisible) return "hidden";
    if (!response) return "unreachable";
    return response.known ? "missing" : "not-loaded";
  } catch {
    return "unreachable";
  }
}

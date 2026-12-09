import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";
import { ANNOTATION_ORIGINS } from "./annotationOrigins";

export {
  ANNOTATION_EXCLUDE_MATCHES,
  ANNOTATION_ORIGINS,
} from "./annotationOrigins";

/**
 * Sent to tabs when the access is gone: their running script stops at once
 * (it can't check permissions itself), where new pages just don't get one.
 */
export const ANNOTATIONS_TURNED_OFF_MESSAGE = "semble:annotations-turned-off";

export function hasAnnotationAccess(): Promise<boolean> {
  return browser.permissions.contains({ origins: ANNOTATION_ORIGINS });
}

/**
 * Shows the browser's prompt. Call it straight from a click, before any
 * await, or the browser refuses: the gesture is gone. In Firefox the popup
 * closes as the prompt opens; the background registers the content script
 * on the grant either way.
 */
export function requestAnnotationAccess(): Promise<boolean> {
  return browser.permissions.request({ origins: ANNOTATION_ORIGINS });
}

/**
 * Gives the access back, which turns annotations off: the background then
 * stops the content script. No prompt, so no gesture needed.
 */
export function removeAnnotationAccess(): Promise<boolean> {
  return browser.permissions.remove({ origins: ANNOTATION_ORIGINS });
}

/** Calls back whenever the access is granted or taken away. */
export function watchAnnotationAccess(listener: () => void): () => void {
  browser.permissions.onAdded.addListener(listener);
  browser.permissions.onRemoved.addListener(listener);
  return () => {
    browser.permissions.onAdded.removeListener(listener);
    browser.permissions.onRemoved.removeListener(listener);
  };
}

/** Lazy, like the other stores: a top-level defineItem crashes the build. */
function createPromptDismissedStore() {
  return storage.defineItem<boolean>("local:annotationPromptDismissed", {
    fallback: false,
  });
}

let promptDismissedStore:
  | ReturnType<typeof createPromptDismissedStore>
  | undefined;

/** Set by "Not now": the popup stops offering annotations. */
export function annotationPromptDismissedStore() {
  return (promptDismissedStore ??= createPromptDismissedStore());
}

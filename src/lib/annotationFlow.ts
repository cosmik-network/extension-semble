/**
 * Runtime messages between the in-page annotation UI (content script) and
 * the background, which owns the API key and makes the calls.
 */

/** Asks the background to save a passage annotation. */
export const ADD_ANNOTATION_MESSAGE = "semble:add-annotation";
/** Asks the background to remove a just-saved annotation card (undo). */
export const REMOVE_ANNOTATION_MESSAGE = "semble:remove-annotation";
/** Asks the background to set the note on a saved annotation card. */
export const UPDATE_ANNOTATION_NOTE_MESSAGE = "semble:update-annotation-note";
/** Asks the background whether the page is in the user's library. */
export const PAGE_SAVED_STATUS_MESSAGE = "semble:page-saved-status";
/** Asks the background to save the page itself to the user's library. */
export const SAVE_PAGE_MESSAGE = "semble:save-page";
/**
 * Broadcast by the background after an in-page annotation change, so an open
 * popup or side panel refetches (content scripts don't receive it).
 */
export const ANNOTATIONS_CHANGED_MESSAGE = "semble:annotations-changed";

/** Payload for {@link ADD_ANNOTATION_MESSAGE}. */
export interface AddAnnotationMessage {
  type: typeof ADD_ANNOTATION_MESSAGE;
  /** The page URL as the content script sees it. */
  url: string;
  /** The selected passage. */
  exact: string;
  /** Text immediately before the selection, for disambiguation. */
  prefix?: string;
  /** Text immediately after the selection, for disambiguation. */
  suffix?: string;
}

export type AddAnnotationResponse =
  | { ok: true; cardId: string; cid: string }
  | { ok: false };

/** Payload for {@link REMOVE_ANNOTATION_MESSAGE}. */
export interface RemoveAnnotationMessage {
  type: typeof REMOVE_ANNOTATION_MESSAGE;
  cardId: string;
}

/** Payload for {@link UPDATE_ANNOTATION_NOTE_MESSAGE}. */
export interface UpdateAnnotationNoteMessage {
  type: typeof UPDATE_ANNOTATION_NOTE_MESSAGE;
  cardId: string;
  /** Blank clears the note. */
  note: string;
}

/** Reply to the remove and update-note messages. */
export interface AnnotationActionResponse {
  ok: boolean;
}

/** Payload for {@link PAGE_SAVED_STATUS_MESSAGE}. */
export interface PageSavedStatusMessage {
  type: typeof PAGE_SAVED_STATUS_MESSAGE;
  /** The page URL as the content script sees it (sender.url wins). */
  url: string;
}

/** Reply to {@link PAGE_SAVED_STATUS_MESSAGE}; undefined `saved` = unknown. */
export interface PageSavedStatusResponse {
  saved?: boolean;
}

/** Payload for {@link SAVE_PAGE_MESSAGE}. */
export interface SavePageMessage {
  type: typeof SAVE_PAGE_MESSAGE;
  url: string;
}

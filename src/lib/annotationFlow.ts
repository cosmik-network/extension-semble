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
 * Sent by the background to the page's content script when "Annotate
 * selection" is picked from the context menu: annotates the current
 * selection as if its Annotate button were clicked.
 */
export const ANNOTATE_SELECTION_MESSAGE = "semble:annotate-selection";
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
  /** `scopeMissing`: the save was rejected with PDS_SCOPE_MISSING, and the
   *  extension surface was opened with the reconnect notice. */
  | { ok: false; scopeMissing?: boolean };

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

/** Payload for {@link ANNOTATE_SELECTION_MESSAGE}. */
export interface AnnotateSelectionMessage {
  type: typeof ANNOTATE_SELECTION_MESSAGE;
}

/**
 * Reply to {@link ANNOTATE_SELECTION_MESSAGE}. Not ok when the site is
 * blocked, or the selection can't be anchored (e.g. it's in a form field).
 */
export type AnnotateSelectionResponse =
  | { ok: true }
  | { ok: false; reason: "blocked" | "unanchorable" };

/**
 * Sent by the side panel or popup to a page's content script when a passage's
 * card is clicked: scrolls the page to the highlight and flashes it.
 */
export const SHOW_PASSAGE_MESSAGE = "semble:show-passage";

/** Payload for {@link SHOW_PASSAGE_MESSAGE}. */
export interface ShowPassageMessage {
  type: typeof SHOW_PASSAGE_MESSAGE;
  cid: string;
}

/** Reply to {@link SHOW_PASSAGE_MESSAGE}; none when the page has no strokes UI. */
export interface ShowPassageResponse {
  shown: boolean;
  /** Whether the page has loaded the passage, so it looked for its text */
  known: boolean;
}

/**
 * Sent by a page when a highlight is clicked. The background opens the side
 * panel (or popup) on its passage, or on a list of them where several overlap.
 */
export const OPEN_PASSAGE_MESSAGE = "semble:open-passage";

/** Payload for {@link OPEN_PASSAGE_MESSAGE}. */
export interface OpenPassageMessage {
  type: typeof OPEN_PASSAGE_MESSAGE;
  cids: string[];
}

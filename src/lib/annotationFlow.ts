/** Runtime message asking the background to save a passage annotation. */
export const ADD_ANNOTATION_MESSAGE = "semble:add-annotation";

/** Payload for {@link ADD_ANNOTATION_MESSAGE} (sent by the content script). */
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

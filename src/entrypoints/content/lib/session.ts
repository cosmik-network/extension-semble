import { browser } from "wxt/browser";
import {
  ADD_ANNOTATION_MESSAGE,
  PAGE_SAVED_STATUS_MESSAGE,
  REMOVE_ANNOTATION_MESSAGE,
  SAVE_PAGE_MESSAGE,
  UPDATE_ANNOTATION_NOTE_MESSAGE,
  type AddAnnotationMessage,
  type AddAnnotationResponse,
  type AnnotationActionResponse,
  type PageSavedStatusMessage,
  type PageSavedStatusResponse,
  type RemoveAnnotationMessage,
  type SavePageMessage,
  type UpdateAnnotationNoteMessage,
} from "../../../lib/annotationFlow";
import { queryKeys } from "../../../lib/queries/queryKeys";
import { queryClient } from "../../../lib/queryClient";
import type { QuoteSelector } from "./textIndex";

/**
 * The passage the in-page annotation UI is showing, shared by the page
 * listeners (which open and dismiss it) and the React UI (which renders it):
 * select → "Annotate"; saved → Saving…/Saved with Add note, Undo, Share;
 * note → the note form, which owns the passage until it closes.
 */

export type Stage = "select" | "saved" | "note";

export interface Passage {
  /** Distinguishes passages, so late API replies can't touch a newer one. */
  id: number;
  selector: QuoteSelector;
  range: Range;
}

export interface Session {
  passage: Passage;
  stage: Stage;
  /** The saved annotation card, once the save lands. */
  savedCardId?: string;
  /** The saved passage's stable cid, for its share link. */
  savedCid?: string;
  /** The save didn't land (API error, or the background is unreachable). */
  hasFailed: boolean;
  /** hasFailed because the PDS lacked an OAuth scope: reconnect needed. */
  scopeMissing: boolean;
  isUndoing: boolean;
}

let session: Session | null = null;
const listeners = new Set<() => void>();

function set(next: Session | null): void {
  session = next;
  for (const listener of listeners) listener();
}

/** Async results may land after the user has moved on to another passage. */
function updateIfStill(
  id: number,
  update: (current: Session) => Session | null,
): void {
  if (session?.passage.id === id) set(update(session));
}

/** Redraws the page's strokes (and refreshes open cards) after a change. */
function refreshAnnotations(): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.annotations.all });
}

async function send<T>(message: unknown): Promise<T | undefined> {
  try {
    return (await browser.runtime.sendMessage(message)) as T | undefined;
  } catch {
    // Background unreachable (e.g. the extension reloaded under the page).
    return undefined;
  }
}

export const getSession = (): Session | null => session;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function open(passage: Passage): void {
  set({ passage, stage: "select", hasFailed: false, scopeMissing: false, isUndoing: false });
}

export function close(): void {
  set(null);
}

export function setStage(stage: Stage): void {
  if (session) set({ ...session, stage });
}

export function annotate(): void {
  if (session?.stage !== "select") return;
  const { id, selector } = session.passage;
  set({ ...session, stage: "saved" });
  document.getSelection()?.removeAllRanges();

  const message: AddAnnotationMessage = {
    type: ADD_ANNOTATION_MESSAGE,
    url: location.href,
    ...selector,
  };
  // A failure stays on the bar until it dismisses, so it's never mistaken
  // for a save; API errors also notify with the reason.
  void send<AddAnnotationResponse>(message).then((response) => {
    if (response?.ok) refreshAnnotations();
    updateIfStill(id, (current) =>
      response?.ok
        ? { ...current, savedCardId: response.cardId, savedCid: response.cid }
        : {
            ...current,
            hasFailed: true,
            // The extension surface opened with the reconnect notice
            scopeMissing: !!response?.scopeMissing,
          },
    );
  });
}

export function undo(): void {
  if (!session?.savedCardId || session.isUndoing) return;
  const { id } = session.passage;
  const message: RemoveAnnotationMessage = {
    type: REMOVE_ANNOTATION_MESSAGE,
    cardId: session.savedCardId,
  };
  set({ ...session, isUndoing: true });
  void send<AnnotationActionResponse>(message).then((response) => {
    if (response?.ok) refreshAnnotations();
    updateIfStill(id, (current) =>
      response?.ok ? null : { ...current, isUndoing: false },
    );
  });
}

/** Saves the note on the just-saved card; resolves whether it landed. */
export async function saveNote(note: string): Promise<boolean> {
  if (!session?.savedCardId) return false;
  const message: UpdateAnnotationNoteMessage = {
    type: UPDATE_ANNOTATION_NOTE_MESSAGE,
    cardId: session.savedCardId,
    note,
  };
  const response = await send<AnnotationActionResponse>(message);
  if (response?.ok) refreshAnnotations();
  return !!response?.ok;
}

/** Whether the page is in the library; undefined when it can't be told. */
export async function isPageSaved(): Promise<boolean | undefined> {
  const message: PageSavedStatusMessage = {
    type: PAGE_SAVED_STATUS_MESSAGE,
    url: location.href,
  };
  return (await send<PageSavedStatusResponse>(message))?.saved;
}

/** Saves the page itself to the library; resolves whether it landed. */
export async function savePage(): Promise<boolean> {
  const message: SavePageMessage = {
    type: SAVE_PAGE_MESSAGE,
    url: location.href,
  };
  return !!(await send<AnnotationActionResponse>(message))?.ok;
}

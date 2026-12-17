import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";
import { getMissingScope, isScopeMissingError } from "./errors";

/** State of the reconnect notice; `null` while hidden. */
export interface ScopeMissingNotice {
  /** The scope the PDS demanded, shown dimmed/monospace when known. */
  scope?: string;
  /** True while the OAuth URL is being fetched (spinner + disabled button). */
  reconnecting: boolean;
  /** True when starting reconnection failed; the notice stays actionable. */
  failed: boolean;
}

/** Asks the background to run the reconnect flow (any surface can send it). */
export const RECONNECT_FOR_SCOPE_MESSAGE = "semble:reconnect-for-scope";

/**
 * The notice lives in storage, not memory: saves made by the background
 * (every in-page annotation) must surface on the page, in the popup, and in
 * the side panel — including a popup opened after the failure landed.
 */
const noticeStore = storage.defineItem<ScopeMissingNotice | null>(
  "local:scopeMissingNotice",
  { fallback: null },
);

let notice: ScopeMissingNotice | null = null;
const listeners = new Set<() => void>();

function setLocal(next: ScopeMissingNotice | null): void {
  notice = next;
  for (const listener of listeners) listener();
}

// Mirror storage into memory: useSyncExternalStore needs a synchronous
// snapshot, and the write may have come from another context.
void noticeStore.getValue().then((value) => setLocal(value ?? null));
noticeStore.watch((value) => setLocal(value ?? null));

/**
 * Records a PDS_SCOPE_MISSING rejection so the notice renders on every
 * surface (page banner, popup, side panel). Deduped: any number of failing
 * requests surface as one notice holding the most recent scope. Resolves
 * true when this call newly showed it, so the background can open a surface
 * only for the first failure.
 */
export async function noteScopeMissingError(error: unknown): Promise<boolean> {
  if (!isScopeMissingError(error)) return false;
  const wasShown = (await noticeStore.getValue()) != null;
  await noticeStore.setValue({
    scope: getMissingScope(error),
    reconnecting: false,
    failed: false,
  });
  return !wasShown;
}

/** Hides the notice (close button). A later failure brings it back. */
export function dismissScopeMissing(): void {
  void noticeStore.setValue(null);
}

/** Subscribes to notice changes. Returns an unsubscribe function. */
export function subscribeScopeMissing(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getScopeMissingSnapshot(): ScopeMissingNotice | null {
  return notice;
}

/** Patches the stored notice, keeping whatever scope it carries. */
async function patchNotice(patch: Partial<ScopeMissingNotice>): Promise<void> {
  const current = await noticeStore.getValue();
  if (!current) return; // dismissed meanwhile: leave it hidden
  await noticeStore.setValue({ ...current, ...patch });
}

/** Marks the stored notice as reconnecting (the background, before its work). */
export async function setScopeReconnecting(): Promise<void> {
  await patchNotice({ reconnecting: true, failed: false });
}

/** Marks the stored notice's reconnection as failed; it stays actionable. */
export async function setScopeReconnectFailed(): Promise<void> {
  await patchNotice({ reconnecting: false, failed: true });
}

/**
 * Starts the reconnect flow by asking the background, which resolves the
 * signed-in handle, fetches the OAuth URL (the page's origin can't call the
 * API), and opens it in a new tab. The notice's own state (spinner, failure)
 * comes back through storage, so every surface stays in sync.
 */
export function requestScopeReconnect(): void {
  browser.runtime
    .sendMessage({ type: RECONNECT_FOR_SCOPE_MESSAGE })
    .catch(() => void setScopeReconnectFailed());
}

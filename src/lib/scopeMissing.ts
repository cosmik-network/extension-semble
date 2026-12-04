import { browser } from "wxt/browser";
import { getMissingScope, isScopeMissingError } from "./errors";
import { getApiBaseUrl } from "./semble";

/** State of the reconnect notice; `null` while hidden. */
export interface ScopeMissingNotice {
  /** The scope the PDS demanded, shown dimmed/monospace when known. */
  scope?: string;
  /** True while the OAuth URL is being fetched (spinner + disabled button). */
  reconnecting: boolean;
  /** True when starting reconnection failed; the notice stays actionable. */
  failed: boolean;
}

let notice: ScopeMissingNotice | null = null;
const listeners = new Set<() => void>();

function setNotice(next: ScopeMissingNotice | null) {
  notice = next;
  for (const listener of listeners) listener();
}

/**
 * Records a PDS_SCOPE_MISSING rejection so the notice renders on the open
 * surface (popup or side panel). Deduped: any number of failing requests
 * surface as one notice holding the most recent scope.
 */
export function noteScopeMissingError(error: unknown): void {
  if (!isScopeMissingError(error)) return;
  setNotice({
    scope: getMissingScope(error),
    reconnecting: false,
    failed: false,
  });
}

/** Hides the notice (close button). A later failure brings it back. */
export function dismissScopeMissing(): void {
  setNotice(null);
}

/** Subscribes to notice changes. Returns an unsubscribe function. */
export function subscribeScopeMissing(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getScopeMissingSnapshot(): ScopeMissingNotice | null {
  return notice;
}

/**
 * Starts the OAuth flow directly with the signed-in user's handle, skipping
 * the sign-in page's handle form. The initiateOAuth endpoint isn't exposed by
 * the SDK, so it's called directly. The returned authUrl opens in a new tab
 * (which also closes the popup); granting the scope refreshes the server-side
 * session, so the API key keeps working.
 */
export async function reconnectToGrantMissingScope(
  handle: string | undefined,
): Promise<void> {
  setNotice({ ...notice, reconnecting: true, failed: false });
  try {
    const params = new URLSearchParams();
    if (handle) params.set("handle", handle);
    const res = await fetch(
      `${getApiBaseUrl()}/network.cosmik.server.initiateOAuth?${params}`,
    );
    if (!res.ok) throw new Error(`initiateOAuth returned ${res.status}`);
    const body = (await res.json()) as { authUrl?: unknown };
    if (typeof body.authUrl !== "string" || !body.authUrl) {
      throw new Error("initiateOAuth response missing authUrl");
    }
    await browser.tabs.create({ url: body.authUrl });
    // The recovery action has been taken — same as the webapp, where
    // navigating away unmounts the notification.
    setNotice(null);
  } catch {
    setNotice({ ...notice, reconnecting: false, failed: true });
  }
}

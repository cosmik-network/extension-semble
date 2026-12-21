import { browser } from "wxt/browser";
import { isSupportedUrl } from "../lib/activeTab";
import {
  ANNOTATION_EXCLUDE_MATCHES,
  ANNOTATION_ORIGINS,
  ANNOTATIONS_TURNED_OFF_MESSAGE,
  hasAnnotationAccess,
  watchAnnotationAccess,
} from "../lib/annotationAccess";
import {
  addAnnotation,
  updateAnnotationAssociations,
} from "../lib/annotations";
import {
  ADD_ANNOTATION_MESSAGE,
  ANNOTATE_SELECTION_MESSAGE,
  ANNOTATIONS_CHANGED_MESSAGE,
  OPEN_PASSAGE_MESSAGE,
  PAGE_SAVED_STATUS_MESSAGE,
  REMOVE_ANNOTATION_MESSAGE,
  SAVE_PAGE_MESSAGE,
  UPDATE_ANNOTATION_NOTE_MESSAGE,
  type AddAnnotationMessage,
  type OpenPassageMessage,
  type AddAnnotationResponse,
  type AnnotateSelectionMessage,
  type AnnotateSelectionResponse,
  type AnnotationActionResponse,
  type PageSavedStatusMessage,
  type PageSavedStatusResponse,
  type RemoveAnnotationMessage,
  type SavePageMessage,
  type UpdateAnnotationNoteMessage,
} from "../lib/annotationFlow";
import {
  blockedSitesStore,
  blockingSites,
  isBlockedSite,
  isPageEntry,
  normalizeSite,
} from "../lib/annotationSettings";
import { describeError, isScopeMissingError } from "../lib/errors";
import {
  addToLibrary,
  getMyProfile,
  isUrlInLibrary,
  removeFromLibrary,
} from "../lib/library";
import {
  RECONNECT_FOR_SCOPE_MESSAGE,
  dismissScopeMissing,
  noteScopeMissingError,
  setScopeReconnectFailed,
  setScopeReconnecting,
} from "../lib/scopeMissing";
import {
  getApiKey,
  hasApiKey,
  handleSembleRpc,
  initApiKey,
  SEMBLE_RPC_MESSAGE,
  SEMBLE_SESSION_CHANGED_MESSAGE,
  SEMBLE_SESSION_MESSAGE,
  subscribeApiKey,
  xrpcUrl,
  type SembleRpcMessage,
  type SembleSessionChange,
} from "../lib/semble";
import { isSembleWebUrl } from "../lib/sembleWeb";
import { BADGE_REFRESH_MESSAGE } from "../lib/badge";
import { openModeStore, type OpenMode } from "../lib/openMode";
import { passageFocusStore } from "../lib/passageFocus";
import { sembleAnnotationUrl } from "../lib/sembleWeb";
import {
  canUseSidePanel,
  hasAutoOpenOnClick,
  openSidePanel,
  setOpenPanelOnActionClick,
} from "../lib/sidepanel";
import {
  CONFIRM_SAVE_ALL_MESSAGE,
  RETRY_SAVE_ALL_MESSAGE,
  type SaveAllCandidate,
  type SaveAllJob,
  saveAllJobStore,
} from "../lib/saveAllTabs";

/** MV3 exposes `action`; MV2 (Firefox) exposes `browserAction`. */
const action = browser.action ?? browser.browserAction;

const BADGE_TEXT = "✓";
const BADGE_COLOR = "#16a34a"; // green — "saved"

/**
 * Saved-state per URL, so rapid tab switches don't re-hit the API. Cleared when
 * the API key changes (login/logout) and per-URL after a save/remove.
 */
const savedCache = new Map<string, boolean>();

const NOTIFICATION_ICON = browser.runtime.getURL("/icons/128.png");

function notify(title: string, message: string): void {
  // Optional permission/area; ignore if unavailable.
  void browser.notifications?.create({
    type: "basic",
    iconUrl: NOTIFICATION_ICON,
    title,
    message,
  });
}

/** Sets (or clears) the saved badge for a specific tab. */
async function setBadge(tabId: number, saved: boolean): Promise<void> {
  try {
    await action.setBadgeText({ tabId, text: saved ? BADGE_TEXT : "" });
    if (saved) {
      await action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOR });
      // Not supported everywhere; ignore if missing.
      await action.setBadgeTextColor?.({ tabId, color: "#ffffff" });
    }
  } catch {
    // Tab closed before the badge update landed — nothing to do.
  }
}

/**
 * Evaluates whether `url` is in the user's library and updates the tab's badge.
 * Clears the badge for unsupported URLs, blocked sites or when signed out.
 * `force` bypasses the cache (used after a save/remove).
 */
async function evaluateTab(
  tabId: number,
  url: string | undefined,
  force = false,
): Promise<void> {
  // Read fresh each time: after a service-worker restart, nothing in memory
  // can be trusted to have loaded yet
  if (
    !hasApiKey() ||
    !isSupportedUrl(url) ||
    isBlockedSite(url, await blockedSitesStore().getValue())
  ) {
    await setBadge(tabId, false);
    return;
  }

  if (!force && savedCache.has(url)) {
    await setBadge(tabId, savedCache.get(url)!);
    return;
  }

  try {
    const saved = await isUrlInLibrary(url);
    savedCache.set(url, saved);
    await setBadge(tabId, saved);
  } catch {
    // Network/auth error — leave the badge cleared rather than misreport.
    await setBadge(tabId, false);
  }
}

/** Re-evaluates the badge for the visible tab in every window. */
async function evaluateVisibleTabs(): Promise<void> {
  const tabs = await browser.tabs.query({ active: true });
  await Promise.all(
    tabs.map((tab) =>
      tab.id != null ? evaluateTab(tab.id, tab.url) : undefined,
    ),
  );
}

/** Re-evaluates the badge for the currently active tab. */
async function evaluateActiveTab(force = false): Promise<void> {
  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (tab?.id != null) {
    if (force && tab.url) savedCache.delete(tab.url);
    await evaluateTab(tab.id, tab.url, force);
  }
}

const BLOCK_SITE_MENU_ID = "semble-block-site";
const BLOCK_PAGE_MENU_ID = "semble-block-page";

const MENU_ITEMS = [
  { id: "semble-save-page", title: "Save page to Semble", contexts: ["page"] },
  { id: "semble-save-link", title: "Save link to Semble", contexts: ["link"] },
  {
    id: "semble-annotate-selection",
    title: "Annotate selection",
    contexts: ["selection"],
  },
  {
    id: "semble-save-window",
    title: "Save all tabs in this window to Semble",
    contexts: ["page"],
  },
  {
    id: BLOCK_SITE_MENU_ID,
    title: "Turn off Semble on this site",
    contexts: ["page", "selection"],
  },
  {
    id: BLOCK_PAGE_MENU_ID,
    title: "Turn off Semble on this page",
    contexts: ["page", "selection"],
  },
] as const;

/** Returns true and notifies/opens options when no key is configured. */
function requireApiKey(): boolean {
  if (hasApiKey()) return true;
  notify("Sign in to Semble", "Add your API key to start saving.");
  void browser.runtime.openOptionsPage();
  return false;
}

/** The open preference, kept in memory: a click's gesture can't wait on storage. */
let currentOpenMode: OpenMode = "popup";

/**
 * Routes toolbar-icon clicks to the popup or the side panel per the user's
 * preference. Side-panel mode clears the action popup and asks Chrome to open
 * the panel on click; popup mode restores the default popup.
 */
async function applyOpenMode(mode: OpenMode): Promise<void> {
  currentOpenMode = mode;
  const manifest = browser.runtime.getManifest() as {
    action?: { default_popup?: string };
  };
  const defaultPopup = manifest.action?.default_popup ?? "popup.html";

  if (mode === "sidepanel") {
    await action.setPopup({ popup: "" });
    await setOpenPanelOnActionClick(true);
  } else {
    await action.setPopup({ popup: defaultPopup });
    await setOpenPanelOnActionClick(false);
  }
}

// --- Open a clicked highlight in the popup or side panel --------------------

/**
 * Opens the popup or side panel, per the user's preference, for a clicked
 * highlight and tells it which passage.
 * The open call goes first and isn't preceded by an await: the browser only
 * allows it while the click's user gesture is live. If it won't open, the
 * passage opens on Semble in a new tab.
 */
async function handleOpenPassage(
  message: OpenPassageMessage,
  sender: { tab?: { windowId?: number } },
): Promise<void> {
  try {
    // Open first, with no await before it: both calls need the click's user
    // gesture. The surface follows the toolbar preference.
    const opened =
      currentOpenMode === "sidepanel" && canUseSidePanel()
        ? openSidePanel(sender.tab?.windowId)
        : action.openPopup();
    await passageFocusStore().setValue({
      cids: message.cids,
      at: Date.now(),
    });
    await opened;
  } catch {
    const [cid] = message.cids;
    if (cid) await browser.tabs.create({ url: sembleAnnotationUrl(cid) });
  }
}

// --- Scope-missing reconnect ------------------------------------------------

/**
 * A save the background made was rejected with PDS_SCOPE_MISSING: record the
 * notice (the popup and side panel render it from storage) and open the popup
 * or side panel per the user's preference, so the reconnect action is right
 * there. Every failure opens it — the notice alone is easy to miss.
 */
async function surfaceScopeMissing(err: unknown, windowId?: number): Promise<void> {
  console.warn("[semble] save rejected — an OAuth scope is missing:", err);
  await noteScopeMissingError(err);
  await openSurfaceForJob(windowId);
}

/**
 * The notice's Reconnect button, from any surface: fetches the OAuth URL with
 * the signed-in user's handle (the sign-in page asks for it when the profile
 * can't be read) and opens it in a new tab. Granting the scope refreshes the
 * server-side session, so the API key keeps working.
 */
async function handleScopeReconnect(): Promise<{ ok: boolean }> {
  await setScopeReconnecting();
  try {
    let handle: string | undefined;
    try {
      handle = (await getMyProfile()).handle;
    } catch {
      // Sign-in page will prompt for the handle.
    }
    const params = new URLSearchParams();
    if (handle) params.set("handle", handle);
    const res = await fetch(
      `${xrpcUrl("network.cosmik.server.initiateOAuth")}?${params}`,
    );
    if (!res.ok) throw new Error(`initiateOAuth returned ${res.status}`);
    const body = (await res.json()) as { authUrl?: unknown };
    if (typeof body.authUrl !== "string" || !body.authUrl) {
      throw new Error("initiateOAuth response missing authUrl");
    }
    await browser.tabs.create({ url: body.authUrl });
    // The recovery action has been taken — the notice's job is done
    dismissScopeMissing();
    return { ok: true };
  } catch {
    await setScopeReconnectFailed();
    return { ok: false };
  }
}

// --- Save all tabs in this window -----------------------------------------

/** Opens the popup or side panel (per the user's preference) to show progress. */
async function openSurfaceForJob(windowId?: number): Promise<void> {
  const mode = await openModeStore().getValue();
  if (mode === "sidepanel" && canUseSidePanel()) {
    try {
      await openSidePanel(windowId);
      return;
    } catch {
      // Gesture may have lapsed (Firefox) — fall through to the popup.
    }
  }
  // Best-effort; bound to the context-menu user gesture. If it can't open, the
  // job still runs and notifies.
  try {
    await action.openPopup?.();
  } catch (error) {
    // No focused window / not supported — the in-page bar still explains
    console.warn("[semble] couldn't open the popup:", error);
  }
}

/** Persists the job, stamping the update time for the popup's staleness gate. */
async function persistJob(job: SaveAllJob): Promise<void> {
  job.updatedAt = Date.now();
  await saveAllJobStore().setValue({ ...job });
}

/**
 * Saves one URL into the job's tallies: skipped if already in the library,
 * counted as saved on success, or recorded in `failedUrls` on error.
 */
async function saveUrlIntoJob(job: SaveAllJob, url: string): Promise<void> {
  try {
    const already = savedCache.get(url) ?? (await isUrlInLibrary(url));
    if (already) {
      job.alreadySaved++;
    } else {
      await addToLibrary({ url });
      job.saved++;
    }
    savedCache.set(url, true);
  } catch {
    job.failedUrls.push(url);
  }
}

/** Saves each URL in turn, persisting progress after every one. */
async function saveEach(job: SaveAllJob, urls: string[]): Promise<void> {
  for (const url of urls) {
    await saveUrlIntoJob(job, url);
    await persistJob(job);
  }
}

/** Re-attempts the job's failed URLs once. */
async function retryFailedUrls(job: SaveAllJob): Promise<void> {
  if (job.failedUrls.length === 0) return;
  const failed = job.failedUrls;
  job.failedUrls = [];
  await saveEach(job, failed);
}

/** Marks the job done, notifies, and refreshes the active tab's badge. */
async function finishJob(job: SaveAllJob): Promise<void> {
  job.status = "done";
  await persistJob(job);

  const parts = [`Saved ${job.saved}`];
  if (job.alreadySaved > 0) parts.push(`${job.alreadySaved} already saved`);
  if (job.failedUrls.length > 0) parts.push(`${job.failedUrls.length} failed`);
  notify("Saved to Semble", parts.join(" · "));

  void evaluateActiveTab(true);
}

/**
 * Snapshots the window's saveable tabs into a pending job and opens the
 * popup/side panel to ask for confirmation. Nothing is saved until the user
 * confirms there (see {@link runConfirmedSaveAll}).
 */
async function requestSaveAllTabs(windowId?: number): Promise<void> {
  const existing = await saveAllJobStore().getValue();
  if (existing?.status === "running") return;

  // Open first, while the context-menu user gesture is still valid.
  await openSurfaceForJob(windowId);

  const tabs = await browser.tabs.query(
    windowId != null ? { windowId } : { currentWindow: true },
  );
  const candidates = new Map<string, SaveAllCandidate>();
  for (const tab of tabs) {
    if (isSupportedUrl(tab.url) && !candidates.has(tab.url)) {
      candidates.set(tab.url, { url: tab.url, title: tab.title });
    }
  }

  if (candidates.size === 0) {
    await saveAllJobStore().setValue(null);
    notify("Nothing to save", "No tabs in this window can be saved to Semble.");
    return;
  }

  await persistJob({
    status: "confirm",
    candidates: [...candidates.values()],
    urls: [],
    total: candidates.size,
    saved: 0,
    alreadySaved: 0,
    failedUrls: [],
    updatedAt: Date.now(),
  });
}

/**
 * Runs the pending job once the user confirms it in the popup/side panel,
 * saving only the `selected` URLs (restricted to the job's own candidates).
 */
async function runConfirmedSaveAll(selected: unknown): Promise<void> {
  const stored = await saveAllJobStore().getValue();
  if (stored?.status !== "confirm") return;

  const chosen = new Set(Array.isArray(selected) ? selected : []);
  const urls = stored.candidates
    .map((candidate) => candidate.url)
    .filter((url) => chosen.has(url));
  if (urls.length === 0) {
    await saveAllJobStore().setValue(null);
    return;
  }

  const job: SaveAllJob = {
    ...stored,
    status: "running",
    urls,
    total: urls.length,
  };
  await persistJob(job);

  await saveEach(job, job.urls);
  await retryFailedUrls(job); // auto-retry failures once
  await finishJob(job);
}

/** Retries the stored job's remaining failures (popup "Try again" button). */
async function retrySaveAllFailures(): Promise<void> {
  const stored = await saveAllJobStore().getValue();
  if (!stored || stored.status === "running" || stored.failedUrls.length === 0) {
    return;
  }
  const job: SaveAllJob = { ...stored, status: "running" };
  await persistJob(job);
  await retryFailedUrls(job);
  await finishJob(job);
}

function createMenus(): void {
  browser.contextMenus.removeAll(() => {
    for (const item of MENU_ITEMS) {
      browser.contextMenus.create({
        id: item.id,
        title: item.title,
        contexts: [...item.contexts],
      });
    }
    void updateBlockSiteMenu();
  });
}

// --- Block this site -------------------------------------------------------

type BlockScope = "site" | "page";

/**
 * What a block menu item does on a page: unblock the entries of its scope
 * that block it, or block the page's host ("site") or its path ("page").
 * Undefined where it doesn't apply: the page item has no page to name on a
 * site's front page, and hides once the whole site is off.
 */
function blockSiteAction(
  url: string | undefined,
  sites: readonly string[],
  scope: BlockScope,
): { block: string } | { unblock: string[] } | undefined {
  if (!isSupportedUrl(url) || isSembleWebUrl(url)) return undefined;
  const blocking = blockingSites(url, sites);
  const ofScope = blocking.filter((s) => isPageEntry(s) === (scope === "page"));
  // A site or parent domain that's off covers every page on it
  if (scope === "page" && blocking.length > ofScope.length) return undefined;
  if (ofScope.length > 0) return { unblock: ofScope };
  if (scope === "page" && blocking.length > 0) return undefined;
  const entry = normalizeSite(url);
  const site = scope === "site" ? entry?.split("/")[0] : entry;
  if (!site || (scope === "page" && !isPageEntry(site))) return undefined;
  return { block: site };
}

let blockMenuUpdate = 0;

/**
 * Chrome can't retitle a menu as it opens, so the block items follow the
 * focused window's active tab instead.
 */
async function updateBlockSiteMenu(): Promise<void> {
  // Calls arrive in bursts; only the latest may write the title
  const update = ++blockMenuUpdate;
  try {
    const [[tab], sites] = await Promise.all([
      browser.tabs.query({ active: true, lastFocusedWindow: true }),
      blockedSitesStore().getValue(),
    ]);
    if (update !== blockMenuUpdate) return;
    for (const [id, scope, fallback] of [
      [BLOCK_SITE_MENU_ID, "site", "Turn off Semble on this site"],
      [BLOCK_PAGE_MENU_ID, "page", "Turn off Semble on this page"],
    ] as const) {
      const toggle = blockSiteAction(tab?.url, sites, scope);
      await browser.contextMenus.update(id, {
        visible: toggle != null,
        title:
          toggle == null
            ? fallback
            : "block" in toggle
              ? scope === "site"
                ? `Turn off Semble on ${toggle.block}`
                : fallback
              : `Turn Semble back on for ${scope === "site" ? toggle.unblock.join(", ") : "this page"}`,
      });
    }
  } catch {
    // Menus not created yet; createMenus updates them once they are
  }
}

async function toggleBlockedSiteFromMenu(
  url: string | undefined,
  scope: BlockScope,
) {
  const store = blockedSitesStore();
  const sites = await store.getValue();
  const toggle = blockSiteAction(url, sites, scope);
  if (!toggle) return;
  await store.setValue(
    "block" in toggle
      ? [...sites, toggle.block]
      : sites.filter((s) => !toggle.unblock.includes(s)),
  );
}

// --- Selection annotation (content script) ---------------------------------

const CONTENT_SCRIPT_ID = "semble-annotate";
const CONTENT_SCRIPT_FILE = "/content-scripts/content.js";

let scriptSync: Promise<void> = Promise.resolve();

/**
 * Registers the annotation content script while site access is granted, and
 * unregisters it once it's gone. Run at startup too: Firefox forgets
 * registrations when it restarts. One run at a time, or two could both
 * register and the second fail as a duplicate.
 */
function syncAnnotationScript(): Promise<void> {
  return (scriptSync = scriptSync.then(async () => {
    const [hasAccess, registered] = await Promise.all([
      hasAnnotationAccess(),
      browser.scripting.getRegisteredContentScripts({
        ids: [CONTENT_SCRIPT_ID],
      }),
    ]);
    if (hasAccess && registered.length === 0) {
      await browser.scripting.registerContentScripts([
        {
          id: CONTENT_SCRIPT_ID,
          matches: ANNOTATION_ORIGINS,
          excludeMatches: ANNOTATION_EXCLUDE_MATCHES,
          js: [CONTENT_SCRIPT_FILE],
          runAt: "document_idle",
        },
      ]);
      await injectIntoOpenTabs();
    } else if (!hasAccess && registered.length > 0) {
      await browser.scripting.unregisterContentScripts({
        ids: [CONTENT_SCRIPT_ID],
      });
      // Unregistering only spares new pages: stop the ones already running
      sendToTabs({ type: ANNOTATIONS_TURNED_OFF_MESSAGE });
    }
  }).catch((error: unknown) => {
    console.error("Couldn't update the annotation script", error);
  }));
}

/**
 * Starts annotations in tabs already open when access was granted, rather than
 * waiting on a reload. A copy already running there (access removed, then
 * granted again) hands over to the new one: WXT retires the older script.
 */
async function injectIntoOpenTabs(): Promise<void> {
  const tabs = await browser.tabs.query({ url: ANNOTATION_ORIGINS });
  await Promise.all(
    tabs.map((tab) => {
      if (tab.id === undefined || isSembleWebUrl(tab.url)) return;
      return browser.scripting
        .executeScript({
          target: { tabId: tab.id },
          files: [CONTENT_SCRIPT_FILE],
        })
        .catch(() => {
          // Pages scripts can't run in (the web store, a discarded tab)
        });
    }),
  );
}

/**
 * Tells an open popup or side panel that annotations changed under it, so it
 * refetches. Fire-and-forget: with no extension page open, nobody listens.
 */
function broadcastAnnotationsChanged(): void {
  void browser.runtime
    .sendMessage({ type: ANNOTATIONS_CHANGED_MESSAGE })
    .catch(() => {
      // No receiver — nothing is open to refresh.
    });
  sendToTabs({ type: ANNOTATIONS_CHANGED_MESSAGE });
}

/**
 * Sends a message to every tab's content script (runtime messages never
 * reach them). Fire-and-forget: tabs without one, like the browser's own
 * pages, just refuse it.
 */
function sendToTabs(message: unknown, exceptTabId?: number): void {
  void browser.tabs.query({}).then((tabs) => {
    for (const tab of tabs) {
      if (tab.id === undefined || tab.id === exceptTabId) continue;
      void browser.tabs.sendMessage(tab.id, message).catch(() => {});
    }
  });
}

/**
 * Saves the passage annotation the in-page selection UI sent. Resolves with
 * the new card's ids so the UI can offer Add note / Undo / Share; failures
 * also notify (the actionable describeError copy lives here).
 */
async function handleAddAnnotation(
  message: AddAnnotationMessage,
  sender: { url?: string; tab?: { id?: number; windowId?: number } | null },
): Promise<AddAnnotationResponse> {
  if (!hasApiKey()) {
    notify("Sign in to Semble", "Add your API key to start annotating.");
    void browser.runtime.openOptionsPage();
    return { ok: false };
  }
  // sender.url (the content script's page) is canonical; the payload's
  // location.href is only a fallback.
  const url = sender.url ?? message.url;
  if (!isSupportedUrl(url)) return { ok: false };

  try {
    const saved = await addAnnotation({
      url,
      selectors: [
        {
          type: "TextQuoteSelector",
          exact: message.exact,
          prefix: message.prefix,
          suffix: message.suffix,
        },
      ],
    });
    // The page itself is not saved by this endpoint, so the badge (which
    // tracks the page) is left alone.
    broadcastAnnotationsChanged();
    return {
      ok: true,
      cardId: saved.annotationCardId,
      cid: saved.annotationCid,
    };
  } catch (err) {
    // The reconnect notice owns scope errors: the surface opens with it, and
    // the in-page bar says "Reconnect needed" instead of "Couldn't save"
    if (isScopeMissingError(err)) {
      await surfaceScopeMissing(err, sender.tab?.windowId);
      return { ok: false, scopeMissing: true };
    }
    notify("Couldn't save annotation", describeError(err) ?? "Please try again.");
    return { ok: false };
  }
}

/**
 * The context menu's "Annotate selection". The page's content script does
 * it, so the passage gets its context and the Saved bar (Add note, Undo,
 * Share) appears; where no script runs (a page loaded before the extension,
 * a subframe) the selected text is saved without context instead.
 */
async function annotateSelectionFromMenu(
  tab: { id?: number; url?: string; windowId?: number } | undefined,
  info: { frameId?: number; pageUrl?: string; selectionText?: string },
): Promise<void> {
  if (!requireApiKey()) return;
  const url = info.pageUrl ?? tab?.url;
  if (!isSupportedUrl(url)) return;
  if (isSembleWebUrl(url)) {
    notify(
      "Annotate in the reader",
      "On Semble, select text in the reader to annotate it.",
    );
    return;
  }
  const notifyBlocked = () =>
    notify(
      "Semble is off on this site",
      "Turn it back on from the right-click menu or Settings to annotate here.",
    );
  if (isBlockedSite(url, await blockedSitesStore().getValue())) {
    notifyBlocked();
    return;
  }

  if (tab?.id != null && !info.frameId) {
    const message: AnnotateSelectionMessage = {
      type: ANNOTATE_SELECTION_MESSAGE,
    };
    try {
      const response = (await browser.tabs.sendMessage(tab.id, message, {
        frameId: 0,
      })) as AnnotateSelectionResponse | undefined;
      if (response?.ok) return;
      if (response?.reason === "blocked") {
        notifyBlocked();
        return;
      }
      if (response) {
        notify(
          "Can't annotate this selection",
          "Select text on the page itself to annotate it.",
        );
        return;
      }
    } catch {
      // No content script in the page; save the bare text below.
    }
  }

  const exact = info.selectionText?.trim();
  if (!exact) return;
  try {
    await addAnnotation({
      url,
      selectors: [{ type: "TextQuoteSelector", exact }],
    });
    broadcastAnnotationsChanged();
    notify("Annotation saved", exact);
  } catch (err) {
    if (isScopeMissingError(err)) await surfaceScopeMissing(err, tab?.windowId);
    else notify("Couldn't save annotation", describeError(err) ?? "Please try again.");
  }
}

/** Undoes a just-saved annotation (the page itself stays in the library). */
async function handleRemoveAnnotation(
  message: RemoveAnnotationMessage,
  sender: { tab?: { windowId?: number } | null },
): Promise<AnnotationActionResponse> {
  try {
    await removeFromLibrary(message.cardId);
    broadcastAnnotationsChanged();
    return { ok: true };
  } catch (err) {
    if (isScopeMissingError(err)) {
      await surfaceScopeMissing(err, sender.tab?.windowId);
    } else {
      notify("Couldn't undo annotation", describeError(err) ?? "Please try again.");
    }
    return { ok: false };
  }
}

/** Sets the note on a saved annotation card. */
async function handleUpdateAnnotationNote(
  message: UpdateAnnotationNoteMessage,
  sender: { tab?: { windowId?: number } | null },
): Promise<AnnotationActionResponse> {
  try {
    await updateAnnotationAssociations({
      cardId: message.cardId,
      note: message.note,
    });
    broadcastAnnotationsChanged();
    return { ok: true };
  } catch (err) {
    if (isScopeMissingError(err)) {
      await surfaceScopeMissing(err, sender.tab?.windowId);
    } else {
      notify("Couldn't save your note", describeError(err) ?? "Please try again.");
    }
    return { ok: false };
  }
}

/** Whether the annotated page is in the library, for the note form's checkbox. */
async function handlePageSavedStatus(
  message: PageSavedStatusMessage,
  sender: { url?: string },
): Promise<PageSavedStatusResponse> {
  const url = sender.url ?? message.url;
  if (!hasApiKey() || !isSupportedUrl(url)) return {};
  try {
    const saved = savedCache.get(url) ?? (await isUrlInLibrary(url));
    savedCache.set(url, saved);
    return { saved };
  } catch {
    return {};
  }
}

/** Saves the annotated page itself (the note form's "also save" checkbox). */
async function handleSavePage(
  message: SavePageMessage,
  sender: { url?: string; tab?: { id?: number; windowId?: number } | null },
): Promise<AnnotationActionResponse> {
  const url = sender.url ?? message.url;
  if (!hasApiKey() || !isSupportedUrl(url)) return { ok: false };
  try {
    await addToLibrary({ url });
    savedCache.set(url, true);
    if (sender.tab?.id != null) await evaluateTab(sender.tab.id, url);
    broadcastAnnotationsChanged();
    return { ok: true };
  } catch (err) {
    if (isScopeMissingError(err)) {
      await surfaceScopeMissing(err, sender.tab?.windowId);
    } else {
      notify("Couldn't save page", describeError(err) ?? "Please try again.");
    }
    return { ok: false };
  }
}

export default defineBackground(() => {
  // Load the stored key (and keep it fresh) before any API call.
  void initApiKey().then(() => evaluateActiveTab());
  void updateBlockSiteMenu();

  // Blocking or unblocking a site changes which badges show.
  blockedSitesStore().watch(() => {
    void evaluateVisibleTabs();
    void updateBlockSiteMenu();
  });

  // Apply the popup/side-panel open preference, and react to changes.
  const openMode = openModeStore();
  void openMode.getValue().then(applyOpenMode);
  openMode.watch((mode) => void applyOpenMode(mode ?? "popup"));

  // Firefox has no auto-open-on-click flag; fires only when the popup is
  // cleared, i.e. side-panel mode is active.
  action.onClicked.addListener(() => {
    if (hasAutoOpenOnClick()) return;
    void openSidePanel();
  });

  void syncAnnotationScript();
  watchAnnotationAccess(() => void syncAnnotationScript());

  // Re-evaluate on login; clear stale state on logout.
  // The key as pages last heard of it. Unset until the first load, which
  // isn't a change: a worker restart reloads the same key.
  let announcedKey: { key: string | undefined } | undefined;
  void initApiKey().then(() => (announcedKey = { key: getApiKey() }));
  subscribeApiKey(() => {
    const key = getApiKey();
    if (announcedKey && announcedKey.key !== key) {
      announcedKey = { key };
      // Pages drop what they fetched for the old account, or for none
      const change: SembleSessionChange = {
        type: SEMBLE_SESSION_CHANGED_MESSAGE,
        signedIn: !!key,
      };
      sendToTabs(change);
    }
    savedCache.clear();
    void saveAllJobStore().setValue(null);
    void evaluateActiveTab(true);
  });

  // --- Toolbar badge --------------------------------------------------------
  browser.tabs.onActivated.addListener(({ tabId }) => {
    void updateBlockSiteMenu();
    browser.tabs.get(tabId).then(
      (tab) => evaluateTab(tabId, tab?.url),
      () => {}, // tab closed before we could read it
    );
  });

  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // The URL or page load changed — the saved state may differ.
    if (changeInfo.url || changeInfo.status === "complete") {
      if (changeInfo.url) savedCache.delete(changeInfo.url);
      void evaluateTab(tabId, tab.url);
      if (tab.active) void updateBlockSiteMenu();
    }
  });

  browser.windows.onFocusChanged.addListener(() => void updateBlockSiteMenu());

  // Popup saves/removes happen in another context; refresh on its signal.
  browser.runtime.onMessage.addListener((message, sender) => {
    if (message?.type === BADGE_REFRESH_MESSAGE) {
      void evaluateActiveTab(true);
    } else if (message?.type === SEMBLE_SESSION_MESSAGE) {
      // A content script asking whether there's a key, never for the key
      return initApiKey().then(() => ({ signedIn: hasApiKey() }));
    } else if (message?.type === ANNOTATIONS_CHANGED_MESSAGE) {
      // A change made in the popup, side panel or a page's card: pass it on
      // to the other pages' strokes (the popup and panel heard it directly)
      sendToTabs(message, sender.tab?.id);
    } else if (message?.type === SEMBLE_RPC_MESSAGE) {
      // A content script's API call (the in-page annotation cards); the key
      // stays here. Await the key's first load, after a worker restart.
      return initApiKey().then(() =>
        handleSembleRpc(message as SembleRpcMessage),
      );
    } else if (message?.type === ADD_ANNOTATION_MESSAGE) {
      // The returned promises resolve the content script's sendMessage,
      // driving the in-page annotation UI's state.
      return handleAddAnnotation(message as AddAnnotationMessage, sender);
    } else if (message?.type === REMOVE_ANNOTATION_MESSAGE) {
      return handleRemoveAnnotation(
        message as RemoveAnnotationMessage,
        sender,
      );
    } else if (message?.type === UPDATE_ANNOTATION_NOTE_MESSAGE) {
      return handleUpdateAnnotationNote(
        message as UpdateAnnotationNoteMessage,
        sender,
      );
    } else if (message?.type === RECONNECT_FOR_SCOPE_MESSAGE) {
      // The reconnect notice's button, from the page, popup, or side panel
      return handleScopeReconnect();
    } else if (message?.type === PAGE_SAVED_STATUS_MESSAGE) {
      return handlePageSavedStatus(message as PageSavedStatusMessage, sender);
    } else if (message?.type === OPEN_PASSAGE_MESSAGE) {
      void handleOpenPassage(message as OpenPassageMessage, sender);
    } else if (message?.type === SAVE_PAGE_MESSAGE) {
      return handleSavePage(message as SavePageMessage, sender);
    } else if (message?.type === CONFIRM_SAVE_ALL_MESSAGE) {
      void runConfirmedSaveAll(message.urls);
    } else if (message?.type === RETRY_SAVE_ALL_MESSAGE) {
      void retrySaveAllFailures();
    }
  });

  // --- Context menus --------------------------------------------------------
  browser.runtime.onInstalled.addListener(createMenus);

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "semble-save-window") {
      if (!requireApiKey()) return;
      void requestSaveAllTabs(tab?.windowId);
      return;
    }
    if (
      info.menuItemId === BLOCK_SITE_MENU_ID ||
      info.menuItemId === BLOCK_PAGE_MENU_ID
    ) {
      void toggleBlockedSiteFromMenu(
        info.pageUrl ?? tab?.url,
        info.menuItemId === BLOCK_PAGE_MENU_ID ? "page" : "site",
      );
      return;
    }
    if (info.menuItemId === "semble-annotate-selection") {
      void annotateSelectionFromMenu(tab, info);
      return;
    }

    const url =
      info.menuItemId === "semble-save-link"
        ? info.linkUrl
        : info.pageUrl;
    if (!isSupportedUrl(url)) return;

    if (!requireApiKey()) return;

    void (async () => {
      try {
        await addToLibrary({ url });
        savedCache.set(url, true);
        // The badge is the tab's, so it follows the tab's own URL (a saved
        // link is another page)
        if (tab?.id != null) await evaluateTab(tab.id, tab.url);
        notify("Saved to Semble", url);
      } catch (err) {
        if (isScopeMissingError(err)) {
          await surfaceScopeMissing(err, tab?.windowId);
        } else {
          notify("Couldn't save to Semble", describeError(err) ?? "Please try again.");
        }
      }
    })();
  });
});

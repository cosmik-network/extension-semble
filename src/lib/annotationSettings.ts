import { storage } from "wxt/utils/storage";

/**
 * Annotation preferences, in extension storage so the content script and
 * the background can read and watch them. Lazy like the other stores:
 * `defineItem` reads storage eagerly, which throws during WXT's build-time
 * entrypoint analysis (wxt-dev/wxt#371).
 */

function createToolbarStore() {
  return storage.defineItem<boolean>("local:showSelectionToolbar", {
    fallback: true,
  });
}

function createBlockedSitesStore() {
  return storage.defineItem<string[]>("local:blockedSites", { fallback: [] });
}

/** Which annotations are drawn on pages: yours, and other people's. */
export interface AnnotationVisibility {
  mine: boolean;
  others: boolean;
}

export const DEFAULT_ANNOTATION_VISIBILITY: AnnotationVisibility = {
  mine: true,
  others: true,
};

function createVisibilityStore() {
  return storage.defineItem<AnnotationVisibility>(
    "local:annotationVisibility",
    { fallback: DEFAULT_ANNOTATION_VISIBILITY },
  );
}

let toolbarStore: ReturnType<typeof createToolbarStore> | undefined;
let visibilityStore: ReturnType<typeof createVisibilityStore> | undefined;
let sitesStore: ReturnType<typeof createBlockedSitesStore> | undefined;

/** Whether selecting text on a page shows the Annotate toolbar. */
export function selectionToolbarStore() {
  return (toolbarStore ??= createToolbarStore());
}

/** Which annotations are drawn on pages. */
export function annotationVisibilityStore() {
  return (visibilityStore ??= createVisibilityStore());
}

/**
 * Hostnames where Semble stays out of the page: no toolbar, no annotating,
 * no badge. Each also covers its subdomains.
 */
export function blockedSitesStore() {
  return (sitesStore ??= createBlockedSitesStore());
}

/**
 * The hostname a user typed, as stored: accepts a bare host or a full URL,
 * lowercased and without a leading "www.". Undefined when it isn't one.
 */
export function normalizeSite(input: string): string | undefined {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return undefined;
  try {
    const { hostname } = new URL(
      /^[a-z][a-z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    // Every entry already covers subdomains, so "*." adds nothing
    const site = hostname.replace(/^(\*\.)?(www\.)?/, "");
    if (site.includes("*")) return undefined;
    return site.includes(".") || site === "localhost" ? site : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The entries that block the URL: its own host's and any parent domain's.
 * Empty when the site isn't blocked.
 */
export function blockingSites(
  url: string | undefined,
  sites: readonly string[],
): string[] {
  if (!url || sites.length === 0) return [];
  let hostname: string;
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return [];
  }
  return sites.filter(
    (site) => hostname === site || hostname.endsWith(`.${site}`),
  );
}

/** Whether the URL's host is one of the sites, or a subdomain of one. */
export function isBlockedSite(
  url: string | undefined,
  sites: readonly string[],
): boolean {
  return blockingSites(url, sites).length > 0;
}

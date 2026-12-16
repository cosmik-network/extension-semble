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

/** An entry's host, and its path when it names one page or section. */
function splitSite(site: string): { host: string; path: string } {
  const slash = site.indexOf("/");
  return slash < 0
    ? { host: site, path: "" }
    : { host: site.slice(0, slash), path: site.slice(slash) };
}

/** Whether the entry names part of a site (has a path) rather than a host. */
export function isPageEntry(site: string): boolean {
  return splitSite(site).path !== "";
}

/**
 * An entry as stored, from what a user typed or a page's URL: a bare host
 * ("example.com") or a host with a path ("example.com/article"). Accepts a
 * full URL. The host is lowercased and loses a leading "www."; the path loses
 * its query, fragment, trailing slash and trailing "*". Undefined when it
 * isn't one.
 */
export function normalizeSite(input: string): string | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  try {
    const { hostname, pathname } = new URL(
      /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed.replace(/\*/g, "%2A")}`,
    );
    // Every entry already covers subdomains, so "*." adds nothing
    const host = hostname.toLowerCase().replace(/^(\*\.)?(www\.)?/, "");
    if (host.includes("*")) return undefined;
    if (!(host.includes(".") || host === "localhost")) return undefined;
    // A trailing wildcard says "and everything below", which is the default
    const path = pathname.replace(/(%2A|\*)+$/i, "").replace(/\/+$/, "");
    if (/%2A|\*/i.test(path)) return undefined;
    return host + path;
  } catch {
    return undefined;
  }
}

/**
 * The entries that block the URL. A host entry covers its subdomains and
 * every page on them. A path entry covers that path and what lies below it,
 * on whole segments: "example.com/a" matches "/a/b" but not "/ab". Empty
 * when nothing blocks the page.
 */
export function blockingSites(
  url: string | undefined,
  sites: readonly string[],
): string[] {
  if (!url || sites.length === 0) return [];
  let hostname: string;
  let pathname: string;
  try {
    ({ hostname, pathname } = new URL(url));
  } catch {
    return [];
  }
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return sites.filter((site) => {
    const entry = splitSite(site);
    if (host !== entry.host && !host.endsWith(`.${entry.host}`)) return false;
    return (
      entry.path === "" ||
      pathname === entry.path ||
      pathname.startsWith(`${entry.path}/`)
    );
  });
}

/** Whether a site entry blocks the URL. */
export function isBlockedSite(
  url: string | undefined,
  sites: readonly string[],
): boolean {
  return blockingSites(url, sites).length > 0;
}

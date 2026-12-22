/** Links into the Semble web app (as opposed to the API, see semble.ts). */

const SEMBLE_WEB_URL =
  import.meta.env.VITE_SEMBLE_WEB_URL ?? "https://semble.so";

/** The web app's list of people to follow. */
export const SEMBLE_PEOPLE_URL = `${SEMBLE_WEB_URL}/explore/profiles`;

const SEMBLE_WEB_ORIGINS = new Set(
  [
    SEMBLE_WEB_URL,
    "https://semble.so",
    "https://www.semble.so",
    "https://dev.semble.so",
  ].map((url) => new URL(url).origin),
);

/** Whether the URL is a page of the Semble web app. */
export function isSembleWebUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    return SEMBLE_WEB_ORIGINS.has(new URL(url).origin);
  } catch {
    return false;
  }
}

/** The web app's page about a URL: its notes, collections and connections. */
export function sembleUrlPage(url: string): string {
  return `${SEMBLE_WEB_URL}/url?id=${encodeURIComponent(url)}`;
}

/** The web app's profile page for a user handle. */
export function sembleProfileUrl(handle: string): string {
  return `${SEMBLE_WEB_URL}/profile/${handle}`;
}

/**
 * The web app's page for a collection, addressed by its author's handle and
 * the collection's AT-URI record key.
 */
export function sembleCollectionUrl(handle: string, rkey: string): string {
  return `${sembleProfileUrl(handle)}/collections/${rkey}`;
}

/**
 * The web app's page for an annotated passage, by its stable cid; `tab`
 * opens one of its tabs (e.g. "connections"), `viaCardId` credits the card
 * that led there.
 */
export function sembleAnnotationUrl(
  cid: string,
  opts?: { tab?: string; viaCardId?: string },
): string {
  const params = new URLSearchParams();
  if (opts?.viaCardId) params.set("viaCardId", opts.viaCardId);
  if (opts?.tab) params.set("annotationTab", opts.tab);
  const query = params.toString();
  return `${SEMBLE_WEB_URL}/annotation/${cid}${query ? `?${query}` : ""}`;
}

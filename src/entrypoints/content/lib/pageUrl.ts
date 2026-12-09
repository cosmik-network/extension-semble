/**
 * The page's URL, kept current through single-page-app navigations (which
 * change it without reloading this script).
 */

let url = location.href;
const listeners = new Set<() => void>();

export const getPageUrl = (): string => url;

export function setPageUrl(next: string): void {
  if (next === url) return;
  url = next;
  for (const listener of listeners) listener();
}

export function subscribePageUrl(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

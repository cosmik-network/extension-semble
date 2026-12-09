/**
 * Annotating pages needs the content script on them, so access to every site:
 * an optional permission, asked for when someone turns annotations on, not at
 * install. Everything else (saving, collections, connections) works without.
 */
export const ANNOTATION_ORIGINS = ["http://*/*", "https://*/*"];

/** The web app's reader annotates on its own. */
export const ANNOTATION_EXCLUDE_MATCHES = [
  "https://semble.so/*",
  "https://www.semble.so/*",
  "https://dev.semble.so/*",
];

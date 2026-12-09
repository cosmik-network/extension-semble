import { useSyncExternalStore } from "react";
import { getApiKey, hasApiKey, subscribeApiKey } from "../semble";

/**
 * The current API key, re-rendering when it's set or cleared (sign-in,
 * logout, or a change made from another extension page).
 */
export function useApiKey(): string | undefined {
  return useSyncExternalStore(subscribeApiKey, getApiKey);
}

/**
 * Whether a key is set, re-rendering as it changes. Unlike {@link useApiKey},
 * this works in a content script, which only learns that from the background.
 */
export function useHasApiKey(): boolean {
  return useSyncExternalStore(subscribeApiKey, hasApiKey);
}

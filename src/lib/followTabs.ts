import { storage } from "wxt/utils/storage";

/**
 * How the side panel treats a tab change. `auto` shows the new page at once.
 * `manual` keeps the old page until the user asks for the new one.
 */
export type FollowTabs = "auto" | "manual";

function createStore() {
  return storage.defineItem<FollowTabs>("local:followTabs", {
    fallback: "auto",
  });
}

let store: ReturnType<typeof createStore> | undefined;

/** Created on first use. `defineItem` reads storage, which fails at build time. */
export function followTabsStore() {
  return (store ??= createStore());
}

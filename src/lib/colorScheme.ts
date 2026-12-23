import type {
  MantineColorScheme,
  MantineColorSchemeManager,
} from "@mantine/core";
import { storage } from "wxt/utils/storage";

function createStore() {
  return storage.defineItem<MantineColorScheme>("local:colorScheme", {
    fallback: "auto",
  });
}

let store: ReturnType<typeof createStore> | undefined;

/** Created on first use. `defineItem` reads storage, which fails at build time. */
export function colorSchemeStore() {
  return (store ??= createStore());
}

// Mantine reads the scheme synchronously, which storage can't do
let current: MantineColorScheme = "auto";
let unwatch: (() => void) | undefined;

/** Run before the first render, so it doesn't flash the wrong theme. */
export async function initColorScheme() {
  current = await colorSchemeStore()
    .getValue()
    .catch(() => current);
}

/**
 * Keeps the theme in extension storage rather than Mantine's localStorage, so
 * the content script can read it too.
 */
export const colorSchemeManager: MantineColorSchemeManager = {
  get: () => current,
  set: (value) => {
    // Mantine also calls this for changes that came from the watcher
    if (value === current) return;
    current = value;
    void colorSchemeStore().setValue(value);
  },
  subscribe: (onUpdate) => {
    unwatch = colorSchemeStore().watch((value) => {
      current = value;
      onUpdate(value);
    });
  },
  unsubscribe: () => unwatch?.(),
  clear: () => {
    current = "auto";
    void colorSchemeStore().removeValue();
  },
};

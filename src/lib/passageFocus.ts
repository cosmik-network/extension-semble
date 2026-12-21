import { storage } from "wxt/utils/storage";

/** What the side panel should show: set when a highlight is clicked. */
export interface PassageFocus {
  /** The highlight's passages: several where overlapping ones merged */
  cids: string[];
  /** When the click happened. A focus this old is ignored. */
  at: number;
}

/** After this long a stored focus is a leftover, not a request. */
export const PASSAGE_FOCUS_MAX_AGE_MS = 15_000;

function createStore() {
  return storage.defineItem<PassageFocus | null>("local:passageFocus", {
    fallback: null,
  });
}

let store: ReturnType<typeof createStore> | undefined;

/** Created on first use. `defineItem` reads storage, which fails at build time. */
export function passageFocusStore() {
  return (store ??= createStore());
}

import { useEffect, useRef, useState } from "react";
import type { WxtStorageItem } from "wxt/utils/storage";

/**
 * Reads and writes an extension-storage item, staying in sync across
 * surfaces via its watcher. Starts at `fallback` until storage answers.
 *
 * Pass the setter a function to change the value from what is stored, not
 * what is rendered: before storage answers, the rendered value is only the
 * fallback, and writing from it would overwrite the stored value.
 */
export function useStoredValue<T>(
  getItem: () => WxtStorageItem<T, Record<string, unknown>>,
  fallback: T,
): [T, (next: T | ((current: T) => T)) => void] {
  const [value, setValue] = useState<T>(fallback);
  // Writes run one at a time, so each functional update sees the last
  const writes = useRef<Promise<void>>(Promise.resolve());
  const hasWritten = useRef(false);

  useEffect(() => {
    const item = getItem();
    let active = true;
    void item.getValue().then((stored) => {
      // A write made meanwhile is newer than this read
      if (active && !hasWritten.current) setValue(stored);
    });
    const unwatch = item.watch((next) => setValue(next ?? fallback));
    return () => {
      active = false;
      unwatch();
    };
    // The item and fallback are fixed per call site
  }, []);

  const update = (next: T | ((current: T) => T)) => {
    hasWritten.current = true;
    const item = getItem();
    writes.current = writes.current.then(async () => {
      const resolved =
        typeof next === "function"
          ? (next as (current: T) => T)(await item.getValue())
          : next;
      setValue(resolved); // the watcher confirms
      await item.setValue(resolved);
    }).catch(() => {
      // Storage refused; the watcher never fires, and later writes go on
    });
  };

  return [value, update];
}

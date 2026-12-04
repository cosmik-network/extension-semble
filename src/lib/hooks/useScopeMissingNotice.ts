import { useSyncExternalStore } from "react";
import {
  getScopeMissingSnapshot,
  subscribeScopeMissing,
} from "../scopeMissing";

/**
 * The scope-missing reconnect notice, fed by the shared query caches' global
 * error handler. `null` while no notice is showing.
 */
export function useScopeMissingNotice() {
  return useSyncExternalStore(subscribeScopeMissing, getScopeMissingSnapshot);
}

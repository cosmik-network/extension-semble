import { useStoredValue } from "../../../lib/hooks";
import {
  PASSAGE_FOCUS_MAX_AGE_MS,
  passageFocusStore,
  type PassageFocus,
} from "../../../lib/passageFocus";

/**
 * The passage a page click asked this panel to show, or `null`. Only the
 * side panel asks for it. A stored focus older than a few seconds is a
 * leftover from an earlier session, so it counts as none.
 */
export function usePassageFocus(enabled: boolean): PassageFocus | null {
  const [focus] = useStoredValue(passageFocusStore, null);
  if (!enabled || !focus) return null;
  return Date.now() - focus.at < PASSAGE_FOCUS_MAX_AGE_MS ? focus : null;
}

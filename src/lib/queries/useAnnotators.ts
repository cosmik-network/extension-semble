import { useQueries } from "@tanstack/react-query";
import type { AnnotationPassage } from "../annotations";
import { getUserProfile } from "../library";
import { hasApiKey } from "../semble";
import { pluralize } from "../text";
import { queryKeys } from "./queryKeys";

/** How many annotators are named before "and N others". */
const SHOWN = 2;

/**
 * Who annotated a passage: "You and Ada", "Ada, Bo and 3 others". The label
 * is empty until their profiles arrive, or if they can't.
 */
export function useAnnotators(
  passage: AnnotationPassage,
  /** Pass `isMine` too: the passage's card list is capped, and can omit you */
  viewer: { myId?: string; isMine: boolean },
  enabled = true,
) {
  const { myId, isMine } = viewer;
  const others = [...new Set(passage.cards.map((card) => card.userId))].filter(
    (id) => id !== myId,
  );
  const ids = myId && isMine ? [myId, ...others] : others;
  const results = useQueries({
    queries: ids.slice(0, SHOWN).map((id) => ({
      queryKey: queryKeys.userProfile(id),
      queryFn: () => getUserProfile(id),
      enabled: enabled && hasApiKey(),
      staleTime: 10 * 60 * 1000,
    })),
  });

  // Together, so the avatars don't shift as each one loads
  const people = results.some((result) => result.isPending)
    ? []
    : results.flatMap((result) => result.data ?? []);
  const more =
    people.length > 0 ? Math.max(passage.libraryCount - people.length, 0) : 0;
  const names = people.map((user) =>
    user.id === myId ? "You" : user.name || `@${user.handle}`,
  );
  const label =
    more > 0
      ? `${names.join(", ")} and ${more} ${pluralize(more, "other")}`
      : names.join(" and ");

  return { people, label };
}

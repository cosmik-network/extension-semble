import { Button, Tooltip } from "@mantine/core";
import { describeError } from "../../../../lib/errors";
import { useSetFollowing } from "../../../../lib/mutations";
import { useIsFollowing } from "../../../../lib/queries";

interface Props {
  user: { id: string; name: string; handle: string };
  /** The follow state, when the list already carries it. */
  initial?: boolean;
  /** Pass false to put off asking for the state, e.g. while off screen. */
  enabled?: boolean;
}

/** Follows or unfollows someone. Renders nothing until the state is known. */
export function FollowButton(props: Props) {
  const query = useIsFollowing(props.user.id, {
    initial: props.initial,
    enabled: props.enabled,
  });
  // Couldn't tell: offer Follow, which does nothing if you already do
  const isFollowing = query.data ?? (query.isError ? false : undefined);
  const follow = useSetFollowing(props.user.id);

  if (isFollowing === undefined) return null;

  // Undefined for a scope-missing rejection, which the reconnect notice owns
  const errorText = follow.error ? describeError(follow.error) : undefined;
  const label = errorText
    ? "Try again"
    : isFollowing
      ? "Following"
      : "Follow";

  return (
    <Tooltip label={errorText} disabled={!errorText} position="top-end">
      <Button
        size="xs"
        variant={errorText || isFollowing ? "light" : "inverse"}
        color={errorText ? "red" : "gray"}
        flex="none"
        aria-label={`${label}: ${props.user.name || `@${props.user.handle}`}`}
        onClick={() => {
          // One at a time, so a rollback always restores the right state
          if (!follow.isPending) follow.mutate(!isFollowing);
        }}
      >
        {label}
      </Button>
    </Tooltip>
  );
}

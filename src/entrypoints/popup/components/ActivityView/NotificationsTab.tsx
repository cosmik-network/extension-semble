import { useEffect, useRef, useState } from "react";
import { Alert, Button, Stack } from "@mantine/core";
import { FiBell } from "react-icons/fi";
import { describeError } from "../../../../lib/errors";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationsRead,
} from "../../../../lib/mutations";
import {
  useMyProfile,
  useNotifications,
  useUnreadCount,
} from "../../../../lib/queries";
import { ActivityRow, ActivityRowSkeleton } from "../ActivityRow";
import { ErrorBoundary } from "../ErrorBoundary";
import { FollowButton } from "../FollowButton";
import { InfiniteList } from "../InfiniteList";
import { useSaveDrawer } from "../SaveUrlDrawer";

/**
 * The user's notifications. Loading them marks them read, rather than leaving
 * the view: the popup can close without running any cleanup.
 */
export function NotificationsTab(props: { active: boolean }) {
  const query = useNotifications({ enabled: props.active });
  const unreadCount = useUnreadCount().data ?? 0;
  const myId = useMyProfile().data?.id;
  const { mutate: markRead } = useMarkNotificationsRead();
  const markAllRead = useMarkAllNotificationsRead();
  const saveDrawer = useSaveDrawer();

  // Tagged "New" until the view closes, even once a refetch says they're read
  const [newIds, setNewIds] = useState<ReadonlySet<string>>(new Set());
  const markedIds = useRef(new Set<string>());
  useEffect(() => {
    if (!props.active) return;
    const ids = (query.data?.pages ?? [])
      .flatMap((page) => page.notifications)
      .filter((item) => !item.isRead && !markedIds.current.has(item.id))
      .map((item) => item.id);
    if (ids.length === 0) return;
    for (const id of ids) markedIds.current.add(id);
    setNewIds((prev) => new Set([...prev, ...ids]));
    markRead(ids);
  }, [props.active, query.data, markRead]);

  const errorText = markAllRead.error
    ? describeError(markAllRead.error)
    : undefined;

  return (
    <Stack gap="xs" h="100%">
      {errorText && (
        <Alert color="red" variant="light" style={{ flexShrink: 0 }}>
          {errorText}
        </Alert>
      )}
      {/* Older ones, on pages not loaded yet, stay unread until this */}
      {unreadCount > 0 && (
        <Button
          size="compact-sm"
          variant="light"
          color="gray"
          ml="auto"
          flex="none"
          loading={markAllRead.isPending}
          onClick={() =>
            markAllRead.mutate(undefined, {
              onSuccess: () => setNewIds(new Set()),
            })
          }
        >
          Mark all as read
        </Button>
      )}
      <InfiniteList
        query={query}
        getItems={(page) => page.notifications}
        getKey={(item) => item.id}
        renderItem={(item) => (
          // One malformed item drops its own row, not the whole popup
          <ErrorBoundary fallback={null}>
            <ActivityRow
              activity={item}
              myId={myId}
              isNew={newIds.has(item.id)}
              action={
                item.isNewFollower && (
                  <FollowButton
                    user={item.user}
                    initial={item.user.isFollowing}
                  />
                )
              }
              onSavePage={saveDrawer.open}
            />
          </ErrorBoundary>
        )}
        renderSkeleton={() => <ActivityRowSkeleton />}
        skeletonCount={4}
        empty={{
          icon: FiBell,
          message: "No notifications yet",
          description:
            "You'll hear here when someone follows you or saves, connects or mentions something of yours.",
        }}
      />
      {saveDrawer.drawer}
    </Stack>
  );
}

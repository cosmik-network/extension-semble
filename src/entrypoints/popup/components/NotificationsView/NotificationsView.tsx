import { useEffect, useRef, useState } from "react";
import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { FiBell } from "react-icons/fi";
import { IoCheckmarkDoneSharp } from "react-icons/io5";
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
import { useCardDrawers } from "../CardDrawers";
import { ErrorBoundary } from "../ErrorBoundary";
import { FollowButton } from "../FollowButton";
import { InfiniteList } from "../InfiniteList";

/**
 * The user's notifications. Loading them marks them read, rather than leaving
 * the view: the popup can close without running any cleanup.
 */
export function NotificationsView() {
  const query = useNotifications();
  const unreadCount = useUnreadCount().data;
  const myId = useMyProfile().data?.id;
  const { mutate: markRead } = useMarkNotificationsRead();
  const markAllRead = useMarkAllNotificationsRead();
  const { actions, drawers } = useCardDrawers();

  // Tagged "New" until the view closes, even once a refetch says they're read
  const [newIds, setNewIds] = useState<ReadonlySet<string>>(new Set());
  const markedIds = useRef(new Set<string>());
  useEffect(() => {
    const ids = (query.data?.pages ?? [])
      .flatMap((page) => page.notifications)
      .filter((item) => !item.isRead && !markedIds.current.has(item.id))
      .map((item) => item.id);
    if (ids.length === 0) return;
    for (const id of ids) markedIds.current.add(id);
    setNewIds((prev) => new Set([...prev, ...ids]));
    markRead(ids);
  }, [query.data, markRead]);

  // The side panel stays open and polls the count: when it goes up, the list
  // is missing something that "Mark all as read" would mark unseen
  const { refetch } = query;
  const lastCount = useRef(unreadCount);
  useEffect(() => {
    const last = lastCount.current;
    lastCount.current = unreadCount;
    if (last !== undefined && unreadCount !== undefined && unreadCount > last) {
      void refetch();
    }
  }, [unreadCount, refetch]);

  const errorText = markAllRead.error
    ? describeError(markAllRead.error)
    : undefined;

  return (
    <Stack gap="sm" flex={1} mih={0}>
      {/* As tall as the button, so the list stays put when that goes */}
      <Group justify="space-between" wrap="nowrap" gap="xs" mih={30} flex="none">
        <Text component="h2" fw={600} fz="lg">
          Notifications
        </Text>
        {/* Older ones, on pages not loaded yet, stay unread until this */}
        {!!unreadCount && (
          <Button
            size="xs"
            variant="light"
            flex="none"
            leftSection={<IoCheckmarkDoneSharp size={16} />}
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
      </Group>
      {errorText && (
        <Alert color="red" variant="light" style={{ flexShrink: 0 }}>
          {errorText}
        </Alert>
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
              cardActions={actions}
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
      {drawers}
    </Stack>
  );
}

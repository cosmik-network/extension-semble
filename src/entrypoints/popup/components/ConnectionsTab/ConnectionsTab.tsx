import { useState } from "react";
import { Alert, Box, Button, Stack } from "@mantine/core";
import { useTimeout } from "@mantine/hooks";
import { FiCheck, FiPlus } from "react-icons/fi";
import { TbPlugConnected } from "react-icons/tb";
import { useConnections } from "../../../../lib/queries";
import { BottomDrawer } from "../BottomDrawer";
import { InfiniteList } from "../InfiniteList";
import { ConnectionItem, ConnectionItemSkeleton } from "../ConnectionItem";
import { ConnectionComposer } from "../ConnectionComposer";

/** How long the "Connection created" confirmation stays up before fading. */
const CONFIRMATION_MS = 2500;

/**
 * Infinite list of the current page's connections (Semble's typed links).
 * Adding one opens the composer in a drawer, like a page card's. Fetches lazily
 * the first time its tab becomes active.
 */
export function ConnectionsTab(props: { url: string; active: boolean }) {
  const query = useConnections(props.url, { enabled: props.active });
  const [composerOpen, setComposerOpen] = useState(false);
  // Kept from when it was opened: the side panel can move to another page
  // meanwhile
  const [composerUrl, setComposerUrl] = useState(props.url);
  const [created, setCreated] = useState(false);

  // Auto-dismiss the confirmation; restarted on each successful create.
  const hideConfirmation = useTimeout(() => setCreated(false), CONFIRMATION_MS);

  function handleCreated() {
    setComposerOpen(false);
    setCreated(true);
    hideConfirmation.clear();
    hideConfirmation.start();
  }

  function openComposer() {
    setComposerUrl(props.url);
    setComposerOpen(true);
  }

  return (
    <Stack gap="xs" h="100%">
      {created && (
        <Alert
          color="green"
          variant="light"
          icon={<FiCheck size={16} />}
          py="xs"
          withCloseButton
          onClose={() => setCreated(false)}
          style={{ flexShrink: 0 }}
        >
          Connection created
        </Alert>
      )}

      {/* Flex wrapper so the trigger stays pinned to the bottom even when the
          list is empty/pending (those states don't grow on their own). */}
      <Box
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <InfiniteList
          query={query}
          getItems={(page) => page.connections}
          getKey={(item) => item.id}
          renderItem={(item) => <ConnectionItem connection={item} />}
          renderSkeleton={() => <ConnectionItemSkeleton />}
          skeletonCount={4}
          // Add connection sits right below, so it isn't repeated here
          empty={{
            icon: TbPlugConnected,
            message: "No connections yet",
            description:
              "Connections link this page to another one and say how the two relate.",
          }}
        />
      </Box>

      <Button
        radius="md"
        color="green"
        leftSection={<FiPlus size={14} />}
        onClick={openComposer}
        style={{ flexShrink: 0 }}
      >
        Add connection
      </Button>

      <BottomDrawer
        title="Add connection"
        size="90%"
        opened={composerOpen}
        onClose={() => setComposerOpen(false)}
      >
        <ConnectionComposer
          key={composerUrl}
          url={composerUrl}
          onClose={() => setComposerOpen(false)}
          onCreated={handleCreated}
        />
      </BottomDrawer>
    </Stack>
  );
}

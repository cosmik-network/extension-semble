import { Alert, Button, Stack, Text } from "@mantine/core";
import { useScopeMissingNotice } from "../../../../lib/hooks";
import {
  dismissScopeMissing,
  requestScopeReconnect,
} from "../../../../lib/scopeMissing";

/**
 * Inline reconnect notice for PDS_SCOPE_MISSING rejections — the extension
 * counterpart of the webapp's "Reconnect needed" notification. Rendered above
 * the main content on every surface; carries the recovery action, so it has
 * no auto-dismiss. The state is shared through storage, so it also appears
 * here when a save made by the background (an in-page annotation) failed.
 */
export function ScopeMissingNotice() {
  const notice = useScopeMissingNotice();

  if (!notice) return null;

  return (
    <Alert
      color="red"
      variant="light"
      title="Reconnect needed"
      withCloseButton
      onClose={dismissScopeMissing}
      mb="sm"
    >
      <Stack gap="xs">
        <Text size="sm">
          Semble needs a permission your account hasn't granted yet.
        </Text>
        {notice.scope && (
          <Text size="xs" c="dimmed" ff="monospace">
            {notice.scope}
          </Text>
        )}
        {notice.failed && (
          <Text size="xs" c="red">
            Couldn't start reconnection — please try again.
          </Text>
        )}
        <Button
          size="xs"
          color="red"
          loading={notice.reconnecting}
          onClick={requestScopeReconnect}
        >
          Reconnect
        </Button>
      </Stack>
    </Alert>
  );
}

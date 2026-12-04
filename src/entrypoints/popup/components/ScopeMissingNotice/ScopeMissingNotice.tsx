import { Alert, Button, Stack, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { useScopeMissingNotice } from "../../../../lib/hooks";
import { getMyProfile, type MyProfile } from "../../../../lib/library";
import { queryKeys } from "../../../../lib/queries";
import {
  dismissScopeMissing,
  reconnectToGrantMissingScope,
} from "../../../../lib/scopeMissing";

/**
 * Inline reconnect notice for PDS_SCOPE_MISSING rejections — the extension
 * counterpart of the webapp's "Reconnect needed" notification. Rendered above
 * the main content on every surface; carries the recovery action, so it has
 * no auto-dismiss.
 */
export function ScopeMissingNotice() {
  const notice = useScopeMissingNotice();
  const queryClient = useQueryClient();

  if (!notice) return null;

  async function reconnect() {
    // Prefer the cached profile (no extra round trip); fall back to fetching
    // it, and finally to no handle — the sign-in page then asks for it.
    let handle = queryClient.getQueryData<MyProfile>(queryKeys.profile)?.handle;
    if (!handle) {
      try {
        handle = (await getMyProfile()).handle;
      } catch {
        // Sign-in page will prompt for the handle.
      }
    }
    await reconnectToGrantMissingScope(handle);
  }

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
          onClick={() => void reconnect()}
        >
          Reconnect
        </Button>
      </Stack>
    </Alert>
  );
}

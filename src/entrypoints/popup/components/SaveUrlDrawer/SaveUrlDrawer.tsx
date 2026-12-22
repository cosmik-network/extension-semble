import { Alert, Button, Center, Loader, Stack, Text } from "@mantine/core";
import { describeError } from "../../../../lib/errors";
import { useMyCollections, useUrlState } from "../../../../lib/queries";
import { BottomDrawer } from "../BottomDrawer";
import { ManageTab } from "../ManageTab";

export interface SaveUrlTarget {
  url: string;
  title?: string;
  inLibrary: boolean;
}

interface Props {
  /** The page to save or edit; kept while closing, so the content stays put. */
  target: SaveUrlTarget | null;
  opened: boolean;
  onClose: () => void;
}

/**
 * Bottom sheet that saves (or edits) a page other than the current one, from
 * a list row. It holds the same collection picker and note as the main tab.
 */
export function SaveUrlDrawer(props: Props) {
  return (
    <BottomDrawer
      title={props.target?.inLibrary ? "Edit saved page" : "Save to library"}
      size="90%"
      opened={props.opened}
      onClose={props.onClose}
    >
      {props.target && (
        <SaveUrlForm target={props.target} onClose={props.onClose} />
      )}
    </BottomDrawer>
  );
}

function SaveUrlForm(props: { target: SaveUrlTarget; onClose: () => void }) {
  const { url, title } = props.target;
  const urlState = useUrlState(url);
  const collections = useMyCollections();

  if (
    (urlState.isError && !urlState.data) ||
    (collections.isError && !collections.data)
  ) {
    // Undefined for a scope-missing rejection, which the reconnect notice owns
    const errorText = describeError(urlState.error ?? collections.error);
    return (
      <Stack gap="xs">
        {errorText && (
          <Alert color="red" variant="light">
            {errorText}
          </Alert>
        )}
        <Button
          radius="md"
          variant="light"
          color="gray"
          loading={urlState.isFetching || collections.isFetching}
          onClick={() => {
            void urlState.refetch();
            void collections.refetch();
          }}
        >
          Retry
        </Button>
      </Stack>
    );
  }

  // The form copies the saved state once, as it mounts, so it waits for a
  // fresh answer rather than starting from a cached one
  if (!urlState.data || !urlState.isFetchedAfterMount || !collections.data) {
    return (
      <Center style={{ flex: 1 }}>
        <Loader size="sm" color="gray" />
      </Center>
    );
  }

  return (
    <Stack gap="xs" style={{ flex: 1, minHeight: 0 }}>
      <Text fz="sm" fw={500} c="bright" lineClamp={1} flex="none">
        {title || url}
      </Text>
      <ManageTab
        key={urlState.data.cardId ?? "unsaved"}
        url={url}
        urlState={urlState.data}
        collections={collections.data}
        onCancel={props.onClose}
        onDone={props.onClose}
      />
    </Stack>
  );
}

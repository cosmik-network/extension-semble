import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, Switch, TextInput } from "@mantine/core";
import { describeError } from "../../../../lib/errors";
import type {
  CollectionAccessType,
  CollectionSummary,
} from "../../../../lib/library";
import { useCreateCollection } from "../../../../lib/mutations";
import { BottomDrawer } from "../BottomDrawer";
import { useDrawerBusy } from "../BottomDrawer/drawerBusy";

/** The server's limit. */
const MAX_NAME_LENGTH = 100;

interface FormProps {
  initialAccessType: CollectionAccessType;
  onClose: () => void;
  onCreated: (collection: CollectionSummary) => void;
}

export function NewCollectionDrawer(props: FormProps & { opened: boolean }) {
  return (
    <BottomDrawer
      title="New collection"
      size="auto"
      opened={props.opened}
      onClose={props.onClose}
    >
      <NewCollectionForm
        initialAccessType={props.initialAccessType}
        onClose={props.onClose}
        onCreated={props.onCreated}
      />
    </BottomDrawer>
  );
}

function NewCollectionForm(props: FormProps) {
  const [name, setName] = useState("");
  const [accessType, setAccessType] = useState(props.initialAccessType);
  const [nameError, setNameError] = useState<string>();
  const createCollection = useCreateCollection();
  useDrawerBusy(createCollection.isPending);

  const errorText = createCollection.error
    ? describeError(createCollection.error)
    : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (createCollection.isPending) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("Enter a name");
      return;
    }
    createCollection.mutate(
      { name: trimmed, accessType },
      {
        onSuccess: (id) => {
          props.onCreated({ id, name: trimmed, accessType });
          props.onClose();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        {errorText && (
          <Alert color="red" variant="light">
            {errorText}
          </Alert>
        )}
        <TextInput
          data-autofocus
          label="Name"
          placeholder="Collection name"
          variant="filled"
          size="sm"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          error={nameError}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setNameError(undefined);
          }}
        />
        <Switch
          label="Open collection"
          description="Let anyone add cards"
          labelPosition="left"
          color="green"
          withThumbIndicator={false}
          styles={{ body: { justifyContent: "space-between" } }}
          checked={accessType === "OPEN"}
          onChange={(event) =>
            setAccessType(event.currentTarget.checked ? "OPEN" : "CLOSED")
          }
        />
        <Group gap="xs" wrap="nowrap">
          <Button
            radius="md"
            variant="light"
            color="gray"
            disabled={createCollection.isPending}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            radius="md"
            flex={1}
            loading={createCollection.isPending}
          >
            Create
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

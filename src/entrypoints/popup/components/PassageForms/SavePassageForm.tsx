import { Alert, Button, Group, Skeleton, Stack } from "@mantine/core";
import { useState } from "react";
import {
  passageQuote,
  type AnnotationLibraryStatus,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { describeError } from "../../../../lib/errors";
import type { CollectionSummary } from "../../../../lib/library";
import {
  useAddAnnotation,
  useCreateCollection,
  useUpdateAnnotationAssociations,
} from "../../../../lib/mutations";
import {
  useAnnotationLibraryStatus,
  useMyCollections,
} from "../../../../lib/queries";
import { useDrawerBusy } from "../BottomDrawer/drawerBusy";
import { CollectionPicker } from "../CollectionPicker";
import { NoteEditor } from "../NoteEditor";
import { SaveSource } from "./PassageSource";

interface Props {
  passage: AnnotationPassage;
  onClose: () => void;
}

/**
 * Saves a passage to your library, or updates your card on it: its note and
 * collections, as in the web app's save-annotation modal. Waits for your
 * card's state, so edits start from what's saved.
 */
export function SavePassageForm(props: Props) {
  const status = useAnnotationLibraryStatus(
    props.passage.url,
    passageQuote(props.passage),
  );

  if (status.isError) {
    return (
      <Stack gap="sm">
        <Alert color="red" variant="light">
          {describeError(status.error) ?? "Couldn't load this annotation."}
        </Alert>
        <Button variant="light" color="gray" radius="md" onClick={props.onClose}>
          Close
        </Button>
      </Stack>
    );
  }

  if (!status.data) {
    return (
      <Stack gap="sm">
        <SaveSource passage={props.passage} />
        <Skeleton h={160} radius="md" />
      </Stack>
    );
  }

  return (
    <SaveForm
      // Saving or removing elsewhere starts the edits over
      key={status.data.card?.id ?? "new"}
      passage={props.passage}
      status={status.data}
      onClose={props.onClose}
    />
  );
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

function SaveForm(props: Props & { status: AnnotationLibraryStatus }) {
  const card = props.status.card;
  const savedNote = card?.note ?? "";
  const savedIds = props.status.collections.map((col) => col.id);

  const [note, setNote] = useState(savedNote);
  const [selectedIds, setSelectedIds] = useState(savedIds);
  // Collections seen so far, so selected ones render by name in any scope
  const [knownCollections, setKnownCollections] = useState(
    () => new Map(props.status.collections.map((col) => [col.id, col])),
  );
  const selectedCollections = selectedIds
    .map((id) => knownCollections.get(id))
    .filter((col): col is CollectionSummary => !!col);

  const collections = useMyCollections();
  const addAnnotation = useAddAnnotation();
  const updateAnnotation = useUpdateAnnotationAssociations();
  const createCollection = useCreateCollection();

  const isSaving = addAnnotation.isPending || updateAnnotation.isPending;
  useDrawerBusy(isSaving);
  const error =
    addAnnotation.error ?? updateAnnotation.error ?? createCollection.error;
  // Undefined for a scope-missing rejection, which has no inline copy here
  const errorText = error
    ? (describeError(error) ?? "Reconnect Semble from the extension to save.")
    : undefined;

  const isDirty =
    !card || note !== savedNote || !sameSet(selectedIds, savedIds);

  function handleToggle(collection: CollectionSummary, checked: boolean) {
    setKnownCollections((prev) =>
      prev.has(collection.id)
        ? prev
        : new Map(prev).set(collection.id, collection),
    );
    setSelectedIds((prev) =>
      checked
        ? [...prev, collection.id]
        : prev.filter((id) => id !== collection.id),
    );
  }

  async function handleCreateCollection(
    name: string,
    accessType: "OPEN" | "CLOSED",
  ) {
    try {
      const id = await createCollection.mutateAsync({ name, accessType });
      setKnownCollections((prev) =>
        new Map(prev).set(id, { id, name: name.trim(), accessType }),
      );
      setSelectedIds((prev) => [...prev, id]);
      return true;
    } catch {
      // Surfaced via createCollection.error
      return false;
    }
  }

  async function handleSave() {
    try {
      if (!card) {
        await addAnnotation.mutateAsync({
          url: props.passage.url,
          selectors: props.passage.selectors,
          note,
          collectionIds: selectedIds,
        });
      } else {
        const addToCollections = selectedIds.filter(
          (id) => !savedIds.includes(id),
        );
        const removeFromCollections = savedIds.filter(
          (id) => !selectedIds.includes(id),
        );
        await updateAnnotation.mutateAsync({
          cardId: card.id,
          note: note !== savedNote ? note : undefined,
          addToCollections: addToCollections.length
            ? addToCollections
            : undefined,
          removeFromCollections: removeFromCollections.length
            ? removeFromCollections
            : undefined,
        });
      }
      props.onClose();
    } catch {
      // Surfaced via the mutations' error state
    }
  }

  return (
    // Fills a drawer, and grows past it when long
    <Stack gap="sm" flex="1 0 auto">
      <SaveSource passage={props.passage} />
      {errorText && (
        <Alert color="red" variant="light">
          {errorText}
        </Alert>
      )}
      <NoteEditor value={note} onChange={setNote} />
      <CollectionPicker
        url={props.passage.url}
        collections={collections.data ?? []}
        selectedCollections={selectedCollections}
        selectedIds={selectedIds}
        onToggle={handleToggle}
        onCreate={handleCreateCollection}
      />
      {/* Pinned to the bottom edge while the form scrolls under it */}
      <Group
        gap="xs"
        wrap="nowrap"
        pos="sticky"
        bottom={-12}
        mt="auto"
        mb={-12}
        py="sm"
        bg="var(--mantine-color-body)"
        style={{ zIndex: 1 }}
      >
        <Button
          radius="md"
          variant="light"
          color="gray"
          disabled={isSaving}
          onClick={props.onClose}
        >
          Cancel
        </Button>
        <Button
          radius="md"
          style={{ flex: 1 }}
          loading={isSaving}
          disabled={!isDirty}
          onClick={() => void handleSave()}
        >
          {card ? "Update" : "Save"}
        </Button>
      </Group>
    </Stack>
  );
}

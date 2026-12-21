import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import type { AnnotationPassage } from "../../../../lib/annotations";
import { describeError } from "../../../../lib/errors";
import {
  useAddAnnotation,
  useUpdateAnnotationAssociations,
} from "../../../../lib/mutations";

const MAX_NOTE_LENGTH = 500;

interface Props {
  passage: AnnotationPassage;
  /** Your card on the passage; without one, saving the note makes it */
  card?: { id: string; note: string };
  onClose: () => void;
}

export function PassageNoteForm(props: Props) {
  const savedNote = props.card?.note ?? "";
  // The full save form has no limit, so a longer note has to stay editable
  const isOverLimit = savedNote.length > MAX_NOTE_LENGTH;
  const [note, setNote] = useState(savedNote);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const addAnnotation = useAddAnnotation();
  const updateAnnotation = useUpdateAnnotationAssociations();
  const isSaving = addAnnotation.isPending || updateAnnotation.isPending;
  const error = addAnnotation.error ?? updateAnnotation.error;

  // Not autoFocus, which on a page scrolls to where the form is before its
  // popover has been placed
  useEffect(() => textareaRef.current?.focus({ preventScroll: true }), []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = note.trim();
    try {
      if (!props.card) {
        await addAnnotation.mutateAsync({
          url: props.passage.url,
          selectors: props.passage.selectors,
          note: trimmed,
          viaCardId: props.passage.id,
        });
      } else if (trimmed !== savedNote.trim()) {
        await updateAnnotation.mutateAsync({
          cardId: props.card.id,
          note: trimmed,
        });
      }
      props.onClose();
    } catch {
      // Surfaced via the mutations' error state
    }
  }

  return (
    // Quirks-mode pages give forms a margin
    <form style={{ margin: 0 }} onSubmit={(event) => void handleSubmit(event)}>
      <Stack gap="xs">
        <Textarea
          ref={textareaRef}
          aria-label={savedNote ? "Edit note" : "Add a note"}
          rows={3}
          maxLength={isOverLimit ? undefined : MAX_NOTE_LENGTH}
          placeholder="What stood out to you?"
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
        {!props.card && (
          <Text fz="xs" c="dimmed">
            This also saves the annotation to your library.
          </Text>
        )}
        {error && (
          <Text fz="xs" c="red" role="alert">
            {describeError(error) ?? "Reconnect Semble to save your note."}
          </Text>
        )}
        <Group justify="space-between" wrap="nowrap" gap="xs">
          <Text fz="xs" c="dimmed">
            {note.length}
            {!isOverLimit && ` / ${MAX_NOTE_LENGTH}`}
          </Text>
          <Group gap="xs" wrap="nowrap">
            <Button
              variant="light"
              color="gray"
              size="xs"
              disabled={isSaving}
              onClick={props.onClose}
            >
              Cancel
            </Button>
            <Button type="submit" size="xs" loading={isSaving}>
              Save
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  );
}

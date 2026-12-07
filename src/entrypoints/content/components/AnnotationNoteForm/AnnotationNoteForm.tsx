import { Button, Checkbox, Group, Stack, Text, Textarea } from "@mantine/core";
import { useEffect, useId, useState } from "react";

const MAX_NOTE_LENGTH = 500;

interface Props {
  /** Saves the note; resolves whether it landed. */
  onSave: (note: string) => Promise<boolean>;
  /** Whether the page itself is in the library (undefined: can't tell). */
  isPageSaved: () => Promise<boolean | undefined>;
  /** Saves the page itself; resolves whether it landed. */
  onSavePage: () => Promise<boolean>;
  onClose: () => void;
}

export function AnnotationNoteForm(props: Props) {
  const noteId = useId();
  const [note, setNote] = useState("");
  // Annotating doesn't save the page, so offer to, as the web app's reader does
  const [isPageSaved, setIsPageSaved] = useState<boolean | undefined>();
  const [savePage, setSavePage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const loadPageSaved = props.isPageSaved;
  useEffect(() => {
    let isCurrent = true;
    void loadPageSaved().then((saved) => {
      if (isCurrent) setIsPageSaved(saved);
    });
    return () => {
      isCurrent = false;
    };
  }, [loadPageSaved]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = note.trim();
    setIsSubmitting(true);
    setError(undefined);
    // One at a time, so a retry after a partial failure skips what landed
    if (savePage) {
      if (!(await props.onSavePage())) {
        setIsSubmitting(false);
        setError("Could not save this page");
        return;
      }
      setSavePage(false);
      setIsPageSaved(true);
    }
    if (trimmedNote && !(await props.onSave(trimmedNote))) {
      setIsSubmitting(false);
      setError("Could not save your note");
      return;
    }
    setIsSubmitting(false);
    props.onClose();
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Add a note to this annotation">
      <Stack gap="sm" w={340} maw="calc(100vw - 2rem)">
        <Text component="label" htmlFor={noteId} size="sm" fw={600}>
          Add a note
        </Text>

        <Textarea
          id={noteId}
          variant="filled"
          rows={3}
          autoFocus
          maxLength={MAX_NOTE_LENGTH}
          placeholder="What stood out to you?"
          value={note}
          onChange={(e) => setNote(e.currentTarget.value)}
          error={error}
        />

        {isPageSaved === false && (
          <Checkbox
            size="xs"
            label="Also save this page to my library"
            checked={savePage}
            onChange={(e) => setSavePage(e.currentTarget.checked)}
          />
        )}

        <Group justify="flex-end" gap="xs">
          <Button variant="light" color="gray" onClick={props.onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Save
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

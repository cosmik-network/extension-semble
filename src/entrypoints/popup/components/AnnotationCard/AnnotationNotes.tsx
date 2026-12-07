import { Anchor, Stack } from "@mantine/core";
import type { AnnotationCardSummary } from "../../../../lib/annotations";
import { useNotesForAnnotation } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { AnnotationNote } from "./AnnotationNote";
import { AnnotationNoteAuthorSkeleton } from "./Skeleton.AnnotationNoteAuthor";

interface Props {
  url: string;
  quote: string;
  cid: string;
  /** The passage list's notes, which know their authors only by id. */
  previewNotes: AnnotationCardSummary[];
}

/**
 * A passage's notes with their authors. The passage list carries notes but
 * not who wrote them, so (like the web app) the authored notes come from the
 * passage's notes endpoint; the preview shows meanwhile, and stays if that
 * request fails.
 */
export function AnnotationNotes(props: Props) {
  const query = useNotesForAnnotation(props.url, props.quote);

  if (query.data) {
    const notes = query.data.pages.flatMap((page) => page.notes);
    return (
      <Stack gap="xs">
        {notes.map((note) => (
          <AnnotationNote key={note.id} note={note.note} author={note.author} />
        ))}
        {query.hasNextPage && (
          <Anchor
            href={sembleAnnotationUrl(props.cid, { tab: "notes" })}
            target="_blank"
            rel="noreferrer"
            fz="xs"
            fw={600}
            c="gray"
          >
            More notes on Semble
          </Anchor>
        )}
      </Stack>
    );
  }

  return (
    <Stack gap="xs">
      {props.previewNotes.map((card) => (
        <AnnotationNote
          key={card.cardId}
          note={card.note}
          authorSlot={
            query.isError ? undefined : <AnnotationNoteAuthorSkeleton />
          }
        />
      ))}
    </Stack>
  );
}

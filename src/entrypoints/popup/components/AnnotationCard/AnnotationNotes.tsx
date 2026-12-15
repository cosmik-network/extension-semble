import { useState } from "react";
import { Anchor, Stack } from "@mantine/core";
import type { AnnotationCardSummary } from "../../../../lib/annotations";
import { useNotesForAnnotation } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { AnnotationNote } from "./AnnotationNote";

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
  const [expanded, setExpanded] = useState(false);

  if (query.data) {
    const all = query.data.pages.flatMap((page) => page.notes);
    const notes = expanded ? all : all.slice(0, COLLAPSED_NOTES);
    return (
      <Stack gap="xs">
        {notes.map((note) => (
          <AnnotationNote
            key={note.id}
            note={note.note}
            author={note.author}
            createdAt={note.createdAt}
          />
        ))}
        {all.length > COLLAPSED_NOTES && (
          <ExpandNotes
            expanded={expanded}
            hidden={all.length - COLLAPSED_NOTES}
            onToggle={() => setExpanded((open) => !open)}
          />
        )}
        {expanded && query.hasNextPage && (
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

  const preview = expanded
    ? props.previewNotes
    : props.previewNotes.slice(0, COLLAPSED_NOTES);
  return (
    <Stack gap="xs">
      {preview.map((card) => (
        <AnnotationNote
          key={card.cardId}
          note={card.note}
          createdAt={card.createdAt}
        />
      ))}
      {props.previewNotes.length > COLLAPSED_NOTES && (
        <ExpandNotes
          expanded={expanded}
          hidden={props.previewNotes.length - COLLAPSED_NOTES}
          onToggle={() => setExpanded((open) => !open)}
        />
      )}
    </Stack>
  );
}

/** Notes shown before the rest fold away. */
const COLLAPSED_NOTES = 2;

function ExpandNotes(props: {
  expanded: boolean;
  hidden: number;
  onToggle: () => void;
}) {
  return (
    <Anchor
      component="button"
      type="button"
      fz="xs"
      fw={600}
      c="gray"
      ta="left"
      onClick={props.onToggle}
    >
      {props.expanded
        ? "Show fewer notes"
        : `Show ${props.hidden} more ${props.hidden === 1 ? "note" : "notes"}`}
    </Anchor>
  );
}

import { Stack, Text } from "@mantine/core";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
import { AnnotationNotes } from "../../../popup/components/AnnotationCard/AnnotationNotes";
import { AnnotationPassage } from "../../../popup/components/AnnotationCard/AnnotationPassage";
import { passageQuote } from "../../lib/annotationGroups";
import { PassageActions } from "./PassageActions";

interface Props {
  passage: Passage;
  onSave: () => void;
  onConnect: () => void;
  /**
   * Whether to show the quote. A single passage's card leaves it out: the
   * reader is looking at it. A merged stroke needs it to tell passages apart.
   */
  showQuote?: boolean;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * What the reader can't see on the page: how many people saved the passage,
 * how many connections it has, and everyone's notes. Then the actions.
 */
export function PassageDetails(props: Props) {
  const quote = passageQuote(props.passage);
  const notes = props.passage.cards.filter((card) => card.note);

  return (
    <Stack gap="md">
      <Stack gap="xs">
        {props.showQuote !== false && <AnnotationPassage quote={quote} />}
        <Text fz="xs" c="dimmed">
          {plural(props.passage.libraryCount, "save")} ·{" "}
          {plural(props.passage.connectionCount ?? 0, "connection")}
        </Text>
        {notes.length === 0 ? (
          <Text fz="sm" c="dimmed">
            No notes yet.
          </Text>
        ) : (
          <AnnotationNotes
            url={props.passage.url}
            quote={quote}
            cid={props.passage.cid}
            previewNotes={notes}
          />
        )}
      </Stack>
      <PassageActions
        passage={props.passage}
        onSave={props.onSave}
        onConnect={props.onConnect}
      />
    </Stack>
  );
}

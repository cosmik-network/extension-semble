import { Stack } from "@mantine/core";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
import { AnnotationNotes } from "../../../popup/components/AnnotationCard/AnnotationNotes";
import { AnnotationPassage } from "../../../popup/components/AnnotationCard/AnnotationPassage";
import { passageQuote } from "../../lib/annotationGroups";
import { PassageActions } from "./PassageActions";

interface Props {
  passage: Passage;
  onSave: () => void;
  onConnect: () => void;
}

/**
 * A passage as an annotation card, like the web app's and the popup's: the
 * quote washed like a highlight, everyone's notes, then the actions.
 */
export function PassageDetails(props: Props) {
  const quote = passageQuote(props.passage);
  const notes = props.passage.cards.filter((card) => card.note);

  return (
    <Stack gap="md">
      <Stack gap="xs">
        <AnnotationPassage quote={quote} />
        {notes.length > 0 && (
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

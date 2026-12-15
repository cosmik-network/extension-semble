import { Stack } from "@mantine/core";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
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

/**
 * A passage in a merged stroke's list: the quote, then its counts and actions.
 * Notes, savers and connections are in the side panel, opened by a click.
 */
export function PassageDetails(props: Props) {
  return (
    <Stack gap="xs">
      {props.showQuote !== false && (
        <AnnotationPassage quote={passageQuote(props.passage)} />
      )}
      <PassageActions
        passage={props.passage}
        onSave={props.onSave}
        onConnect={props.onConnect}
      />
    </Stack>
  );
}

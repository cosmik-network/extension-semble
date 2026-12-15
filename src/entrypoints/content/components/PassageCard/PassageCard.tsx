import { Box, CloseButton, Stack, Text } from "@mantine/core";
import { useState } from "react";
import type { AnnotationPassage } from "../../../../lib/annotations";
import type { AnnotationGroup } from "../../lib/annotationGroups";
import { ConnectPassageForm } from "./ConnectPassageForm";
import { MergedPassageFeed } from "./MergedPassageFeed";
import { PassageDetails } from "./PassageDetails";
import { SavePassageForm } from "./SavePassageForm";

/**
 * Tall enough for the save form's collection list, short of most screens,
 * and within the room the popover found beside the stroke.
 */
const MAX_HEIGHT = "min(560px, 80vh, var(--passage-card-room, 80vh))";

interface Props {
  group: AnnotationGroup;
  onClose: () => void;
}

type Action = { kind: "save" | "connect"; passage: AnnotationPassage };

/**
 * A stroke's card: a close button floating over the top-right corner (a click
 * outside closes it too, but nothing says so) over one passage's annotation
 * card, or every passage of a merged stroke. Saving or connecting a passage
 * takes the whole card, as the web app's modal and drawer do; Cancel or done
 * comes back.
 */
export function PassageCard(props: Props) {
  const [action, setAction] = useState<Action | null>(null);
  const [only, ...rest] = props.group.passages;
  const back = () => setAction(null);

  const handlers = (passage: AnnotationPassage) => ({
    onSave: () => setAction({ kind: "save", passage }),
    onConnect: () => setAction({ kind: "connect", passage }),
  });

  let title;
  let body;
  if (action?.kind === "save") {
    title = (
      <Text fw={600} fz="sm" c="bright">
        Save annotation
      </Text>
    );
    body = <SavePassageForm passage={action.passage} onClose={back} />;
  } else if (action?.kind === "connect") {
    title = (
      <Text fw={600} fz="sm" c="bright">
        New connection
      </Text>
    );
    body = <ConnectPassageForm passage={action.passage} onClose={back} />;
  } else {
    body =
      only && rest.length === 0 ? (
        <PassageDetails
          passage={only.passage}
          showQuote={false}
          {...handlers(only.passage)}
        />
      ) : (
        <MergedPassageFeed group={props.group} handlers={handlers} />
      );
  }

  return (
    // The wrapper stays unscrolled so the close button floats over the card's
    // corner even when the content scrolls. The inner box scrolls down only:
    // wide rows (the collection scope pills) scroll themselves instead of
    // widening the card
    <Box w={340} pos="relative">
      <CloseButton
        size="sm"
        radius="xl"
        aria-label="Close"
        onClick={props.onClose}
        pos="absolute"
        top={0}
        right={0}
        style={{ zIndex: 1 }}
      />
      <Box
        mah={MAX_HEIGHT}
        p="sm"
        style={{ overflowY: "auto", overscrollBehavior: "contain" }}
      >
        <Stack gap={action ? "sm" : "xs"}>
          {title}
          {body}
        </Stack>
      </Box>
    </Box>
  );
}

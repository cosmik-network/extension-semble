import { Box, CloseButton, Divider, Stack, Text } from "@mantine/core";
import { useState } from "react";
import {
  passageQuote,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import {
  ConnectPassageForm,
  PassageNoteForm,
  SavePassageForm,
} from "../../../popup/components/PassageForms";
import type { AnnotationGroup } from "../../lib/annotationGroups";
import { PassageActionBar } from "./PassageActionBar";
import { PassageSwitcher } from "./PassageSwitcher";

/**
 * Tall enough for the save form's collection list, short of most screens,
 * and within the room the popover found beside the stroke.
 */
const MAX_HEIGHT = "min(560px, 80vh, var(--passage-card-room, 80vh))";

interface Props {
  group: AnnotationGroup;
  onClose: () => void;
}

type ActionKind = "save" | "connect" | "note";

/** A stroke's actions, with a switcher where several passages overlap. */
export function PassageCard(props: Props) {
  const passages = props.group.passages;
  const [index, setIndex] = useState(0);
  const [action, setAction] = useState<{
    kind: ActionKind;
    passage: AnnotationPassage;
  } | null>(null);
  const item = passages[index] ?? passages[0];

  if (action) {
    return (
      <PassageForm
        kind={action.kind}
        passage={action.passage}
        onDone={() => setAction(null)}
        onClose={props.onClose}
      />
    );
  }
  if (!item) return null;

  const start = (kind: ActionKind) => () =>
    setAction({ kind, passage: item.passage });

  return (
    <Box p={4}>
      {passages.length > 1 && (
        <>
          <PassageSwitcher
            item={item}
            index={passages.indexOf(item)}
            total={passages.length}
            onStep={(delta) =>
              setIndex(
                (passages.indexOf(item) + delta + passages.length) %
                  passages.length,
              )
            }
          />
          <Divider mx={-4} my={4} />
        </>
      )}
      <PassageActionBar
        key={item.passage.cid}
        passage={item.passage}
        onSave={start("save")}
        onConnect={start("connect")}
        onNote={start("note")}
      />
    </Box>
  );
}

function PassageForm(props: {
  kind: ActionKind;
  passage: AnnotationPassage;
  /** Saved or cancelled: back to the bar */
  onDone: () => void;
  onClose: () => void;
}) {
  const { kind, passage, onDone } = props;
  const card = useAnnotationLibraryStatus(passage.url, passageQuote(passage))
    .data?.card;
  const title = {
    save: card ? "Update annotation" : "Save annotation",
    connect: "New connection",
    note: card?.note ? "Edit note" : "Add a note",
  }[kind];

  return (
    // Only the inner box scrolls, so the close button stays in the corner
    <Box w={340} pos="relative">
      <CloseButton
        size="sm"
        radius="xl"
        aria-label="Close"
        onClick={props.onClose}
        pos="absolute"
        top={8}
        right={8}
        style={{ zIndex: 2 }}
      />
      <Box
        mah={MAX_HEIGHT}
        p="sm"
        style={{ overflowY: "auto", overscrollBehavior: "contain" }}
      >
        <Stack gap="sm">
          <Text fw={600} fz="sm" c="bright">
            {title}
          </Text>
          {kind === "save" && (
            <SavePassageForm passage={passage} onClose={onDone} />
          )}
          {kind === "connect" && (
            <ConnectPassageForm passage={passage} onClose={onDone} />
          )}
          {kind === "note" && (
            <PassageNoteForm
              passage={passage}
              card={card && { id: card.id, note: card.note }}
              onClose={onDone}
            />
          )}
        </Stack>
      </Box>
    </Box>
  );
}

import { Box, Card, Stack } from "@mantine/core";
import { useScrollFade } from "../../../popup/hooks/useScrollFade";
import type { AnnotationPassage } from "../../../../lib/annotations";
import type { AnnotationGroup } from "../../lib/annotationGroups";
import { PassageDetails } from "./PassageDetails";

/** About two cards, so the list reads as one and stays near its stroke. */
const LIST_MAX_HEIGHT = 300;

/**
 * A merged stroke's passages, each as its own annotation card, in page
 * order: overlapping quotes show their own range, and each keeps its actions.
 * The list scrolls under the card's pinned header, its edges fading like
 * the popup's lists.
 */
interface Props {
  group: AnnotationGroup;
  /** Save and connect for a passage: the card takes them over */
  handlers: (passage: AnnotationPassage) => {
    onSave: () => void;
    onConnect: () => void;
  };
}

export function MergedPassageFeed(props: Props) {
  const { setViewport, maskImage, updateFade } = useScrollFade();

  // Scrolls down only: a plain box, so wide rows (the collection scope
  // pills) scroll themselves instead of widening the card
  return (
    <Box
      ref={setViewport}
      mah={LIST_MAX_HEIGHT}
      onScroll={updateFade}
      style={{
        overflowY: "auto",
        overscrollBehavior: "contain",
        maskImage,
        WebkitMaskImage: maskImage,
      }}
    >
      <Stack gap="xs">
        {props.group.passages.map((item) => (
          <Card key={item.passage.cid} withBorder radius="lg" p="sm">
            <PassageDetails
              passage={item.passage}
              {...props.handlers(item.passage)}
            />
          </Card>
        ))}
      </Stack>
    </Box>
  );
}

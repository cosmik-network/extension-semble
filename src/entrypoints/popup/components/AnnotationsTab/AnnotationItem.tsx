import { Card, Group, Stack, Text } from "@mantine/core";
import type { AnnotationPassage } from "../../../../lib/annotations";
import { pluralize } from "../../../../lib/text";
import { getRelativeTime } from "../../../../lib/time";
import classes from "./AnnotationItem.module.css";

/** A saved passage aggregate: the quote, its reach, and latest activity. */
export function AnnotationItem(props: { annotation: AnnotationPassage }) {
  const { annotation } = props;
  const quote = annotation.selectors[0]?.exact;
  // The capped card preview lists notes first, so this is the note to surface.
  const note = annotation.cards.find((card) => card.note)?.note;
  if (!quote) return null;

  return (
    <Card withBorder radius="lg" p="xs">
      <Stack gap={6}>
        <Text
          c="bright"
          fz="sm"
          fs="italic"
          lineClamp={3}
          className={classes.quote}
        >
          “{quote.trim()}”
        </Text>
        {note && (
          <Text c="gray" fz="xs" lineClamp={2}>
            {note}
          </Text>
        )}
        <Group gap="xxs" wrap="nowrap">
          <Text c="dimmed" fw={500} fz="xs">
            {pluralize(annotation.libraryCount, "saver")}
          </Text>
          <Text c="dimmed" fz="xs">
            ·
          </Text>
          <Text c="dimmed" fw={500} fz="xs">
            {getRelativeTime(annotation.updatedAt)}
          </Text>
        </Group>
      </Stack>
    </Card>
  );
}

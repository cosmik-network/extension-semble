import { Anchor, Spoiler, Text } from "@mantine/core";
import type { AnnotationUser } from "../../../../lib/annotations";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { getRelativeTime } from "../../../../lib/time";

interface Props {
  note: string;
  /** Unknown while the notes load: the passage list knows authors by id only. */
  author?: AnnotationUser;
  createdAt: string;
}

/**
 * One person's note, as a single run of text: their name, the note, then its
 * age. No avatar or bubble, so a passage with several notes stays short.
 */
export function AnnotationNote(props: Props) {
  const author = props.author;

  return (
    // Three lines of sm text, so a long note folds instead of taking the card
    <Spoiler
      maxHeight={3 * 14 * 1.55}
      showLabel="more"
      hideLabel="less"
      styles={{ control: { fontSize: "var(--mantine-font-size-xs)" } }}
    >
      <Text fz="sm" c="bright" style={{ whiteSpace: "pre-wrap" }}>
        {author && (
          <Anchor
            href={sembleProfileUrl(author.handle)}
            target="_blank"
            rel="noreferrer"
            fz="sm"
            fw={600}
            c="dimmed"
            underline="never"
          >
            {author.name || `@${author.handle}`}
          </Anchor>
        )}
        {author && " "}
        {props.note}{" "}
        <Text span fz="xs" c="dimmed">
          {getRelativeTime(props.createdAt)}
        </Text>
      </Text>
    </Spoiler>
  );
}

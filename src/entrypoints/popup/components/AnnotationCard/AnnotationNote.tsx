import { Anchor, Avatar, Group, Paper, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import type { AnnotationUser } from "../../../../lib/annotations";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";

interface Props {
  note: string;
  author?: AnnotationUser;
  /** Stands in for the author row, e.g. a skeleton while it loads. */
  authorSlot?: ReactNode;
}

/**
 * One person's note on a passage: their avatar and name over a bubble, like
 * the web app's inline note card.
 */
export function AnnotationNote(props: Props) {
  const author = props.author;
  const hasAuthorRow = !!author || !!props.authorSlot;

  return (
    <Stack gap={6}>
      {author ? (
        <Group gap={6} wrap="nowrap" miw={0}>
          <Anchor
            href={sembleProfileUrl(author.handle)}
            target="_blank"
            rel="noreferrer"
            display="flex"
          >
            <Avatar
              src={author.avatarUrl?.replace("avatar", "avatar_thumbnail")}
              name={author.name || author.handle}
              alt={`${author.handle}'s avatar`}
              size={20}
              radius="sm"
            />
          </Anchor>
          <Anchor
            href={sembleProfileUrl(author.handle)}
            target="_blank"
            rel="noreferrer"
            fz="sm"
            fw={600}
            c="bright"
            underline="never"
            lineClamp={1}
          >
            {author.name || `@${author.handle}`}
          </Anchor>
        </Group>
      ) : (
        props.authorSlot
      )}

      <Paper
        bg="light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-5))"
        radius="lg"
        py={8}
        px={10}
        w="fit-content"
        maw="100%"
        // The corner under the author's avatar is flatter, pointing at them
        style={hasAuthorRow ? { borderTopLeftRadius: 6 } : undefined}
      >
        <Text fz="sm" c="bright" style={{ whiteSpace: "pre-wrap" }}>
          {props.note}
        </Text>
      </Paper>
    </Stack>
  );
}

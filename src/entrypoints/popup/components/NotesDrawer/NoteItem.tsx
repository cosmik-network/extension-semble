import { Anchor, Avatar, Group, Paper, Stack, Text } from "@mantine/core";
import type { UrlNote } from "../../../../lib/notes";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { getRelativeTime } from "../../../../lib/time";
import { Clamped } from "../AnnotationCard";

export function NoteItem(props: { note: UrlNote; isMine: boolean }) {
  const { author, text, createdAt } = props.note;
  return (
    <Paper bg="var(--mantine-color-gray-light)" radius="lg" py={10} px={12}>
      <Group gap={8} wrap="nowrap" align="flex-start">
        <Avatar
          src={author.avatarUrl?.replace("avatar", "avatar_thumbnail")}
          name={author.name || author.handle}
          alt=""
          size={28}
        />
        <Stack gap={4} flex={1} miw={0}>
          <Text fz="sm" c="dimmed" lineClamp={1}>
            <Anchor
              href={sembleProfileUrl(author.handle)}
              target="_blank"
              rel="noreferrer"
              inherit
              fw={600}
              c="bright"
            >
              {props.isMine ? "You" : author.name || `@${author.handle}`}
            </Anchor>
            {" · "}
            {getRelativeTime(createdAt)}
          </Text>
          <Clamped>
            <Text fz="sm" c="bright" style={{ whiteSpace: "pre-wrap" }}>
              {text}
            </Text>
          </Clamped>
        </Stack>
      </Group>
    </Paper>
  );
}

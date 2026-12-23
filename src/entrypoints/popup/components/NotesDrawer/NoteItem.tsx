import { Anchor, Avatar, Card, Group, Stack, Text } from "@mantine/core";
import type { UrlNote } from "../../../../lib/notes";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { getRelativeTime } from "../../../../lib/time";
import { Clamped } from "../AnnotationCard";

/** Someone's note, as on the web app's notes tab: the text, then who and when. */
export function NoteItem(props: { note: UrlNote }) {
  const { author, text, createdAt } = props.note;
  const profileUrl = sembleProfileUrl(author.handle);
  return (
    <Card withBorder radius="lg" p="sm">
      <Stack>
        <Clamped lines={9}>
          <Text fz="sm" fs="italic" style={{ whiteSpace: "pre-wrap" }}>
            {text}
          </Text>
        </Clamped>
        <Group gap="xs" wrap="nowrap">
          <Avatar
            component="a"
            href={profileUrl}
            target="_blank"
            rel="noreferrer"
            // The name beside it is the same link
            tabIndex={-1}
            aria-hidden
            src={author.avatarUrl?.replace("avatar", "avatar_thumbnail")}
            name={author.name || author.handle}
            alt=""
            size="sm"
          />
          <Group gap={4} wrap="nowrap" miw={0}>
            <Anchor
              href={profileUrl}
              target="_blank"
              rel="noreferrer"
              fz="sm"
              fw={500}
              c="bright"
              lineClamp={1}
            >
              {author.name || `@${author.handle}`}
            </Anchor>
            <Text fz="sm" c="gray" flex="none">
              · {getRelativeTime(createdAt)}
            </Text>
          </Group>
        </Group>
      </Stack>
    </Card>
  );
}

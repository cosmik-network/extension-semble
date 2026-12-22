import { useState } from "react";
import {
  Anchor,
  AspectRatio,
  Avatar,
  Box,
  Card,
  Group,
  Image,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import type { Connection } from "../../../../lib/connections";
import { Clamped } from "../AnnotationCard";
import { ConnectionLabel } from "./ConnectionLabel";
import linkClasses from "../../styles/linkCard.module.css";
import classes from "./ConnectionItem.module.css";

/**
 * A connection of the current page, shown as the page on its other end. The
 * title's link stretches over the whole card, under the note's "Read more".
 */
export function ConnectionItem(props: { connection: Connection }) {
  const { other, type, note, curator } = props.connection;
  const domain = domainFromUrl(other.url);
  const [imageError, setImageError] = useState(false);

  return (
    <Card withBorder radius="lg" p="xs" pos="relative">
      <Stack gap={6}>
        <Group
          justify="space-between"
          align="flex-start"
          wrap="nowrap"
          gap="md"
        >
          <Stack gap={2} align="flex-start" flex={1} miw={0}>
            <Text c="blue" fw={500} fz="xs" lineClamp={1}>
              {domain}
            </Text>
            <Tooltip label={other.url} openDelay={500}>
              <Anchor
                href={other.url}
                target="_blank"
                rel="noreferrer"
                underline="never"
                c="bright"
                fz="sm"
                fw={500}
                lineClamp={2}
                className={linkClasses.link}
              >
                {other.title || other.url}
              </Anchor>
            </Tooltip>
          </Stack>
          {other.imageUrl && !imageError && (
            <AspectRatio ratio={1}>
              <Image
                src={other.imageUrl}
                alt=""
                radius="md"
                w={45}
                h={45}
                onError={() => setImageError(true)}
              />
            </AspectRatio>
          )}
        </Group>

        {note && (
          <Box className={classes.note}>
            <Clamped>
              <Text
                c="gray"
                fz="sm"
                fs="italic"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {note}
              </Text>
            </Clamped>
          </Box>
        )}

        {/* As on the web app, below the note; a long handle wraps under it */}
        <Group justify="space-between" gap={6}>
          <ConnectionLabel type={type} />
          <Group gap="xxs" wrap="nowrap" miw={0}>
            <Avatar
              src={curator.avatarUrl}
              name={curator.name}
              size="xs"
              radius="sm"
            />
            <Text c="dimmed" fw={500} fz="xs" lineClamp={1}>
              @{curator.handle}
            </Text>
          </Group>
        </Group>
      </Stack>
    </Card>
  );
}

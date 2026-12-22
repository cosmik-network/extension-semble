import { useState } from "react";
import {
  Anchor,
  AspectRatio,
  Badge,
  Button,
  Card,
  Group,
  Image,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import type { SimilarUrl } from "../../../../lib/library";
import classes from "./RelatedItem.module.css";

/**
 * A page in a results list. The title's link stretches over the whole card;
 * the Save button sits above it, since a button can't be inside a link.
 */
export function RelatedItem(props: {
  item: SimilarUrl;
  /** Opens the form to save the page, or edit it once saved. */
  onSave: () => void;
}) {
  const { metadata, inLibrary } = props.item;
  const domain = domainFromUrl(metadata.url);
  const action = inLibrary ? "Edit" : "Save";
  const [imageError, setImageError] = useState(false);

  return (
    <Card
      withBorder
      radius="lg"
      p="xs"
      pos="relative"
      className={classes.root}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
        <Stack gap={0} flex={1} miw={0}>
          <Group gap={4} wrap="nowrap">
            <Text c="blue" fw={500} fz="xs" lineClamp={1}>
              {domain}
            </Text>
            {inLibrary && (
              <Badge
                size="xs"
                color="green"
                variant="light"
                style={{ flexShrink: 0 }}
              >
                Saved
              </Badge>
            )}
            <Button
              size="compact-xs"
              variant="light"
              color="gray"
              ml="auto"
              pos="relative"
              flex="none"
              className={classes.action}
              aria-label={`${action} ${metadata.title || domain}`}
              onClick={props.onSave}
            >
              {action}
            </Button>
          </Group>
          <Tooltip label={metadata.url} openDelay={500}>
            <Anchor
              href={metadata.url}
              target="_blank"
              rel="noreferrer"
              underline="never"
              c="bright"
              fz="sm"
              fw={500}
              lineClamp={2}
              className={classes.link}
            >
              {metadata.title || metadata.url}
            </Anchor>
          </Tooltip>
          {metadata.description && (
            <Text c="gray" fz="xs" mt={4} lineClamp={2}>
              {metadata.description}
            </Text>
          )}
        </Stack>
        {metadata.imageUrl && !imageError && (
          <AspectRatio ratio={1}>
            <Image
              src={metadata.imageUrl}
              alt=""
              radius="md"
              w={45}
              h={45}
              onError={() => setImageError(true)}
            />
          </AspectRatio>
        )}
      </Group>
    </Card>
  );
}

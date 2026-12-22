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
import { FiPlus } from "react-icons/fi";
import { IoMdCheckmark } from "react-icons/io";
import { TbPlugConnected } from "react-icons/tb";
import { domainFromUrl } from "../../../../lib/activeTab";
import type { SimilarUrl } from "../../../../lib/library";
import { pluralize } from "../../../../lib/text";
import type { CardActions } from "../CardDrawers";
import classes from "../../styles/linkCard.module.css";

/**
 * A page in a results list. The title's link stretches over the whole card;
 * its buttons stack above that link, since a button can't be inside one.
 */
export function RelatedItem(props: {
  item: SimilarUrl;
  actions: CardActions;
}) {
  const { metadata, inLibrary, libraryCount, connectionCount, isConnected } =
    props.item;
  const domain = domainFromUrl(metadata.url);
  const name = metadata.title || domain;
  const saveIcon = inLibrary ? (
    <IoMdCheckmark size={16} />
  ) : (
    <FiPlus size={16} />
  );
  const connectIcon = <TbPlugConnected size={14} />;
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
      {/* As on the web app's cards: a check once saved, green once connected,
          and everyone's counts */}
      <Group
        gap="xs"
        mt="xs"
        pos="relative"
        w="fit-content"
        className={classes.actions}
      >
        <Tooltip label={inLibrary ? "Edit" : "Save"}>
          <Button
            size="compact-sm"
            variant="light"
            color="gray"
            aria-label={`${inLibrary ? "Edit" : "Save"} ${name}, ${libraryCount} ${pluralize(libraryCount, "save")}`}
            leftSection={libraryCount > 0 ? saveIcon : undefined}
            onClick={() => props.actions.save(props.item)}
          >
            {libraryCount || saveIcon}
          </Button>
        </Tooltip>
        <Tooltip label="Connect to another page">
          <Button
            size="compact-sm"
            variant="light"
            color={isConnected ? "green" : "gray"}
            aria-label={`Connect ${name}, ${connectionCount} ${pluralize(connectionCount, "connection")}${isConnected ? ", including yours" : ""}`}
            leftSection={connectionCount > 0 ? connectIcon : undefined}
            onClick={() => props.actions.connect(props.item)}
          >
            {connectionCount || connectIcon}
          </Button>
        </Tooltip>
      </Group>
    </Card>
  );
}

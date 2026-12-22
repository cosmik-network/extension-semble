import { Fragment, type ReactNode } from "react";
import {
  Anchor,
  Avatar,
  Badge,
  Box,
  Card,
  Group,
  Menu,
  ScrollArea,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import type { Activity, ActivityCollection } from "../../../../lib/activity";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { pluralize } from "../../../../lib/text";
import { getRelativeTime } from "../../../../lib/time";
import { Clamped } from "../AnnotationCard";
import { BotLabel } from "../BotLabel";
import { ACTIVITY_ICONS } from "./activityIcons";
import classes from "./ActivityRow.module.css";

/** How many collections are named before "and N other collections". */
const SHOWN_COLLECTIONS = 2;

const collectionColor = (collection: ActivityCollection) =>
  collection.isOpen ? "green" : "grape";

function CollectionNames(props: { collections: ActivityCollection[] }) {
  const shown = props.collections.slice(0, SHOWN_COLLECTIONS);
  const rest = props.collections.slice(SHOWN_COLLECTIONS);
  return (
    <>
      {shown.map((collection, i) => (
        <Fragment key={collection.id}>
          {i > 0 && ", "}
          <Anchor
            href={collection.href}
            target="_blank"
            rel="noreferrer"
            inherit
            c={collectionColor(collection)}
          >
            {collection.name}
          </Anchor>
        </Fragment>
      ))}
      {rest.length > 0 && (
        <>
          {" and "}
          <Menu shadow="sm" position="bottom-start">
            <Menu.Target>
              <Anchor component="button" type="button" inherit fw={600} c="gray">
                {rest.length} other {pluralize(rest.length, "collection")}
              </Anchor>
            </Menu.Target>
            <Menu.Dropdown maw={300}>
              <ScrollArea.Autosize mah={150} type="auto">
                {rest.map((collection) => (
                  <Menu.Item
                    key={collection.id}
                    component="a"
                    href={collection.href}
                    target="_blank"
                    rel="noreferrer"
                    fz="sm"
                    fw={500}
                    c={collectionColor(collection)}
                  >
                    {collection.name}
                  </Menu.Item>
                ))}
              </ScrollArea.Autosize>
            </Menu.Dropdown>
          </Menu>
        </>
      )}
    </>
  );
}

/** Who did what, and when, with what they wrote alongside it. */
export function ActivityHeader(props: {
  activity: Activity;
  isNew?: boolean;
  /** Sits at the end of the sentence's row, e.g. a Follow button. */
  action?: ReactNode;
}) {
  const { type, user, text, collections, note, createdAt } = props.activity;
  const badge = ACTIVITY_ICONS[type];
  const Icon = badge?.icon;

  return (
    <Box pos="relative">
      {/* Right padding keeps the action clear of the scrollbar */}
      <Card
        radius="lg"
        p="xs"
        pr="sm"
        className={classes.header}
        data-new={props.isNew || undefined}
      >
        <Stack gap="xs">
          <Group gap="xs" wrap="nowrap">
            <Box pos="relative" flex="none">
              <Avatar
                component="a"
                href={sembleProfileUrl(user.handle)}
                target="_blank"
                rel="noreferrer"
                // The name beside it is the same link
                tabIndex={-1}
                aria-hidden
                src={user.avatarUrl?.replace("avatar", "avatar_thumbnail")}
                name={user.name || user.handle}
              />
              {Icon && (
                <ThemeIcon
                  size={20}
                  radius="xl"
                  color={badge.color}
                  pos="absolute"
                  bottom={-4}
                  right={-5}
                  className={classes.typeIcon}
                >
                  <Icon size={10} aria-hidden />
                </ThemeIcon>
              )}
            </Box>
            <Box flex={1} miw={0}>
              <Text fz="sm" fw={500}>
                <Anchor
                  href={sembleProfileUrl(user.handle)}
                  target="_blank"
                  rel="noreferrer"
                  inherit
                  fw={600}
                  c="bright"
                >
                  {user.name || `@${user.handle}`}
                </Anchor>{" "}
                {user.isBot && (
                  <>
                    <BotLabel />{" "}
                  </>
                )}
                {text}
                {collections.length > 0 && " "}
                <CollectionNames collections={collections} />
              </Text>
              <Text fz="xs" fw={600} c="gray">
                {getRelativeTime(createdAt)}
              </Text>
            </Box>
            {props.action}
          </Group>

          {note && (
            <Clamped>
              <Text
                fz="sm"
                fw={500}
                c="gray"
                fs="italic"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {note}
              </Text>
            </Clamped>
          )}
        </Stack>
      </Card>
      {props.isNew && (
        <Badge
          size="sm"
          variant="filled"
          tt="none"
          pos="absolute"
          top={-9}
          right={14}
        >
          New
        </Badge>
      )}
    </Box>
  );
}

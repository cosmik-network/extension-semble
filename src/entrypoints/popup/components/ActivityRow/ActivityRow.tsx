import { Fragment, useState, type ReactNode } from "react";
import {
  Anchor,
  Avatar,
  Badge,
  Button,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import type { Activity } from "../../../../lib/activity";
import type { SimilarUrl } from "../../../../lib/library";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { pluralize } from "../../../../lib/text";
import { getRelativeTime } from "../../../../lib/time";
import { Clamped } from "../AnnotationCard";
import { ActivityPreviewCard } from "./ActivityPreviewCard";

/** How many collections are named before "and N others". */
const SHOWN_COLLECTIONS = 2;

interface Props {
  activity: Activity;
  myId?: string;
  isNew?: boolean;
  /** Sits at the end of the sentence's row, e.g. a Follow button. */
  action?: ReactNode;
  /** Opens the form to save (or edit) a page the activity is about. */
  onSavePage: (page: SimilarUrl) => void;
}

/** Someone's activity as a sentence, over cards for what it's about. */
export function ActivityRow(props: Props) {
  const { user, text, collections, note, previews, createdAt } =
    props.activity;
  const [isExpanded, setIsExpanded] = useState(false);
  const shownCollections = collections.slice(0, SHOWN_COLLECTIONS);
  const moreCollections = collections.length - shownCollections.length;
  const morePreviews = previews.length - 1;
  const age = getRelativeTime(createdAt);

  return (
    <Stack gap="xs" pb="md">
      {/* Right padding keeps the action clear of the scrollbar */}
      <Group gap={8} pr="sm" wrap="nowrap" align="flex-start">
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
          size={32}
        />
        <Stack gap={2} flex={1} miw={0}>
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
            {text}
            {shownCollections.map((collection, i) => (
              <Fragment key={collection.id}>
                {i > 0 ? ", " : " "}
                <Anchor
                  href={collection.href}
                  target="_blank"
                  rel="noreferrer"
                  inherit
                  fw={600}
                  c="bright"
                >
                  {collection.name}
                </Anchor>
              </Fragment>
            ))}
            {moreCollections > 0 &&
              ` and ${moreCollections} ${pluralize(moreCollections, "other")}`}
          </Text>
          <Group gap={6}>
            <Text fz="xs" c="dimmed">
              {age === "now" ? "Just now" : `${age} ago`}
            </Text>
            {props.isNew && (
              <Badge size="xs" variant="light">
                New
              </Badge>
            )}
          </Group>
        </Stack>
        {props.action}
      </Group>

      {note && (
        <Clamped>
          <Text fz="sm" c="dimmed" fs="italic" style={{ whiteSpace: "pre-wrap" }}>
            {note}
          </Text>
        </Clamped>
      )}

      {(isExpanded ? previews : previews.slice(0, 1)).map((preview) => (
        <ActivityPreviewCard
          key={preview.id}
          preview={preview}
          myId={props.myId}
          onSavePage={props.onSavePage}
        />
      ))}
      {morePreviews > 0 && (
        <Button
          size="compact-xs"
          variant="light"
          color="gray"
          w="fit-content"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((value) => !value)}
        >
          {isExpanded ? "Show less" : `Show ${morePreviews} more`}
        </Button>
      )}
    </Stack>
  );
}

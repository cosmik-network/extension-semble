import { useEffect, useState } from "react";
import {
  ActionIcon,
  Button,
  Divider,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { BsTrash2Fill } from "react-icons/bs";
import { FaBluesky } from "react-icons/fa6";
import { FiPlus } from "react-icons/fi";
import { IoMdCheckmark } from "react-icons/io";
import { MdOutlineStickyNote2 } from "react-icons/md";
import { TbPlugConnected } from "react-icons/tb";
import type { AnnotationPassage } from "../../../../lib/annotations";
import { describeError } from "../../../../lib/errors";
import { useRemoveFromLibrary } from "../../../../lib/mutations";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { passageQuote } from "../../lib/annotationGroups";
import { blueskyShareHref } from "../../lib/blueskyShareHref";
import { BUTTON_RADIUS } from "../SelectionToolbar/SelectionToolbar";

interface Props {
  passage: AnnotationPassage;
  /** Save it as your own, or update yours: note and collections */
  onSave: () => void;
  onConnect: () => void;
  /** Pill style, like the Annotate popover: subtle buttons in one row */
  inline?: boolean;
}

/**
 * Save, connect and more for a passage, like the web app's annotation card
 * actions: saving someone else's passage is how you add it as your own.
 */
export function PassageActions(props: Props) {
  const quote = passageQuote(props.passage);
  const status = useAnnotationLibraryStatus(props.passage.url, quote);
  const myCard = status.data?.card;
  const isInLibrary = !!myCard;
  const removeAnnotation = useRemoveFromLibrary();
  const removeError = removeAnnotation.error
    ? (describeError(removeAnnotation.error) ??
      "Couldn't remove the annotation.")
    : undefined;
  const libraryCount = props.passage.libraryCount;
  const connectionCount = props.passage.connectionCount ?? 0;
  const noteCount = props.passage.cards.filter((card) => card.note).length;
  // The first click arms the button; a second within 3s removes. A stray
  // click on a hover card then can't delete an annotation.
  const [confirming, setConfirming] = useState(false);
  // Red on hover, so the button says what it does before the click
  const [trashHot, setTrashHot] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timeout = window.setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(timeout);
  }, [confirming]);
  const look = props.inline
    ? ({ variant: "subtle", radius: BUTTON_RADIUS } as const)
    : ({ variant: "light", radius: "xl" } as const);
  const saveIcon = isInLibrary ? (
    <IoMdCheckmark size={18} />
  ) : (
    <FiPlus size={18} />
  );

  return (
    <Stack gap="xs">
      <Group gap={2} wrap="nowrap">
        {/* Your copy: update it, or take it back */}
        <Group gap={props.inline ? 2 : "xs"} wrap="nowrap">
          <Tooltip
            label={isInLibrary ? "Update" : "Save"}
            withArrow
            withinPortal={false}
          >
            <Button
              {...look}
              color="gray"
              size="xs"
              aria-label={isInLibrary ? "Update annotation" : "Save annotation"}
              onClick={props.onSave}
              leftSection={saveIcon}
            >
              {libraryCount}
            </Button>
          </Tooltip>
          {isInLibrary && (
            <Tooltip
              label={confirming ? "Click again to remove" : "Remove annotation"}
              withArrow
              withinPortal={false}
            >
              <ActionIcon
                {...look}
                variant={confirming ? "filled" : look.variant}
                color={confirming || trashHot ? "red" : "gray"}
                onMouseEnter={() => setTrashHot(true)}
                onMouseLeave={() => setTrashHot(false)}
                disabled={removeAnnotation.isPending}
                aria-label={
                  confirming
                    ? "Confirm removing the annotation"
                    : "Remove annotation"
                }
                onClick={() => {
                  if (!confirming) return setConfirming(true);
                  setConfirming(false);
                  if (myCard) removeAnnotation.mutate(myCard.id);
                }}
              >
                <BsTrash2Fill size={14} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>

        <Divider orientation="vertical" my={6} mx={2} />

        {/* The passage's links and notes */}
        <Group gap={props.inline ? 2 : "xs"} wrap="nowrap">
          <Tooltip
            label="Connect to another card"
            withArrow
            withinPortal={false}
          >
            <Button
              {...look}
              color={status.data?.isConnected ? "green" : "gray"}
              size="xs"
              aria-label="Connect"
              onClick={props.onConnect}
              leftSection={<TbPlugConnected size={15} />}
            >
              {connectionCount}
            </Button>
          </Tooltip>

          <Tooltip label="Notes on Semble" withArrow withinPortal={false}>
            <Button
              {...look}
              component="a"
              href={sembleAnnotationUrl(props.passage.cid, { tab: "notes" })}
              target="_blank"
              rel="noopener noreferrer"
              color="gray"
              size="xs"
              aria-label={`${noteCount} ${noteCount === 1 ? "note" : "notes"}`}
              leftSection={<MdOutlineStickyNote2 size={16} />}
            >
              {noteCount}
            </Button>
          </Tooltip>
        </Group>

        <Divider orientation="vertical" my={6} mx={2} />

        <Tooltip label="Share via Bluesky" withArrow withinPortal={false}>
          <ActionIcon
            {...look}
            component="a"
            href={blueskyShareHref(quote, props.passage.cid)}
            target="_blank"
            rel="noopener noreferrer"
            color="gray"
            aria-label="Share via Bluesky"
          >
            <FaBluesky size={14} />
          </ActionIcon>
        </Tooltip>
      </Group>
      {removeError && (
        <Text size="xs" c="red">
          {removeError}
        </Text>
      )}
    </Stack>
  );
}

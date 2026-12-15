import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { BsThreeDots, BsTrash2Fill } from "react-icons/bs";
import { FaBluesky } from "react-icons/fa6";
import { FiPlus } from "react-icons/fi";
import { IoMdCheckmark } from "react-icons/io";
import { LuExternalLink } from "react-icons/lu";
import { MdOutlineStickyNote2 } from "react-icons/md";
import { TbPlugConnected } from "react-icons/tb";
import type { AnnotationPassage } from "../../../../lib/annotations";
import { describeError } from "../../../../lib/errors";
import { useRemoveFromLibrary } from "../../../../lib/mutations";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { passageQuote } from "../../lib/annotationGroups";
import { blueskyShareHref } from "../../lib/blueskyShareHref";

interface Props {
  passage: AnnotationPassage;
  /** Save it as your own, or update yours: note and collections */
  onSave: () => void;
  onConnect: () => void;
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
  const saveIcon = isInLibrary ? (
    <IoMdCheckmark size={18} />
  ) : (
    <FiPlus size={18} />
  );

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Group gap="xs">
          <Tooltip label="Save or update" withArrow withinPortal={false}>
            <Button
              variant="light"
              color="gray"
              size="xs"
              radius="xl"
              leftSection={libraryCount > 0 ? saveIcon : undefined}
              aria-label={
                isInLibrary ? "In your library, update it" : "Save to library"
              }
              onClick={props.onSave}
            >
              {libraryCount || saveIcon}
            </Button>
          </Tooltip>

          <Tooltip
            label="Connect to another card"
            withArrow
            withinPortal={false}
          >
            <Button
              variant="light"
              color={status.data?.isConnected ? "green" : "gray"}
              size="xs"
              radius="xl"
              leftSection={
                connectionCount > 0 ? <TbPlugConnected size={15} /> : undefined
              }
              aria-label="Connect"
              onClick={props.onConnect}
            >
              {connectionCount || <TbPlugConnected size={15} />}
            </Button>
          </Tooltip>
        </Group>

        {/* Portals (into the shadow root's target): in place, the card's
            overflow and the merged feed's scroll box would clip it */}
        <Menu shadow="sm" position="bottom-end">
          <Menu.Target>
            <ActionIcon
              variant="light"
              color="gray"
              radius="xl"
              aria-label="More"
            >
              <BsThreeDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              component="a"
              href={sembleAnnotationUrl(props.passage.cid)}
              target="_blank"
              rel="noopener noreferrer"
              leftSection={<LuExternalLink />}
            >
              Open in Semble
            </Menu.Item>
            <Menu.Item
              component="a"
              href={blueskyShareHref(quote, props.passage.cid)}
              target="_blank"
              rel="noopener noreferrer"
              leftSection={<FaBluesky />}
            >
              Share via Bluesky
            </Menu.Item>
            {isInLibrary && (
              <>
                <Menu.Item
                  leftSection={<MdOutlineStickyNote2 />}
                  onClick={props.onSave}
                >
                  Edit note
                </Menu.Item>
                <Menu.Item leftSection={<FiPlus />} onClick={props.onSave}>
                  Add to collections
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<BsTrash2Fill />}
                  disabled={removeAnnotation.isPending}
                  onClick={() => myCard && removeAnnotation.mutate(myCard.id)}
                >
                  Remove annotation
                </Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>
      </Group>
      {removeError && (
        <Text size="xs" c="red">
          {removeError}
        </Text>
      )}
    </Stack>
  );
}

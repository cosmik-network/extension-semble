import { ActionIcon, Button, Group, Tooltip } from "@mantine/core";
import { FaBluesky } from "react-icons/fa6";
import { FiPlus } from "react-icons/fi";
import { IoMdCheckmark } from "react-icons/io";
import { LuExternalLink, LuLocate } from "react-icons/lu";
import { TbPlugConnected } from "react-icons/tb";
import {
  passageQuote,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { blueskyShareHref } from "../../../../lib/blueskyShareHref";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";

interface Props {
  passage: AnnotationPassage;
  onSave: () => void;
  onConnect: () => void;
  onShowOnPage: () => void;
}

export function PassageActions(props: Props) {
  const quote = passageQuote(props.passage);
  const status = useAnnotationLibraryStatus(props.passage.url, quote);
  const isSaved = !!status.data?.card;
  const libraryCount = props.passage.libraryCount;
  const connectionCount = props.passage.connectionCount ?? 0;
  const saveLabel = isSaved ? "Update" : "Save";

  return (
    <Group justify="space-between" wrap="nowrap" gap="xs">
      <Group gap="xs" wrap="nowrap">
        <Tooltip label={saveLabel} withArrow>
          <Button
            variant="light"
            color="gray"
            size="xs"
            leftSection={
              isSaved ? <IoMdCheckmark size={18} /> : <FiPlus size={18} />
            }
            aria-label={`${saveLabel} annotation (${libraryCount})`}
            onClick={props.onSave}
          >
            {libraryCount}
          </Button>
        </Tooltip>
        <Tooltip label="Connect to another card" withArrow>
          <Button
            variant="light"
            color={status.data?.isConnected ? "green" : "gray"}
            size="xs"
            leftSection={
              connectionCount > 0 ? <TbPlugConnected size={15} /> : undefined
            }
            aria-label={
              connectionCount > 0
                ? `Connect to another card (${connectionCount})`
                : "Connect to another card"
            }
            onClick={props.onConnect}
          >
            {connectionCount || <TbPlugConnected size={15} />}
          </Button>
        </Tooltip>
      </Group>

      <Group gap="xs" wrap="nowrap">
        <Tooltip label="Show on page" position="top-end" withArrow>
          <ActionIcon
            variant="light"
            color="gray"
            radius="xl"
            aria-label="Show on page"
            onClick={props.onShowOnPage}
          >
            <LuLocate size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Share via Bluesky" position="top-end" withArrow>
          <ActionIcon
            component="a"
            href={blueskyShareHref(quote, props.passage.cid)}
            target="_blank"
            rel="noopener noreferrer"
            variant="light"
            color="gray"
            radius="xl"
            aria-label="Share via Bluesky"
          >
            <FaBluesky size={14} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Open in Semble" position="top-end" withArrow>
          <ActionIcon
            component="a"
            href={sembleAnnotationUrl(props.passage.cid)}
            target="_blank"
            rel="noopener noreferrer"
            variant="light"
            color="gray"
            radius="xl"
            aria-label="Open in Semble"
          >
            <LuExternalLink size={15} />
          </ActionIcon>
        </Tooltip>
      </Group>
    </Group>
  );
}

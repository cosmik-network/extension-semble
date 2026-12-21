import { ActionIcon, Button, Divider, Group, Tooltip } from "@mantine/core";
import { FaBluesky, FaRegNoteSticky } from "react-icons/fa6";
import { FiPlus } from "react-icons/fi";
import { IoMdCheckmark } from "react-icons/io";
import { TbPlugConnected } from "react-icons/tb";
import {
  passageQuote,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { blueskyShareHref } from "../../../../lib/blueskyShareHref";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import { BUTTON_RADIUS } from "../SelectionToolbar/SelectionToolbar";

const BLUESKY_BLUE = "#0085ff";

interface Props {
  passage: AnnotationPassage;
  onSave: () => void;
  onConnect: () => void;
  onNote: () => void;
}

export function PassageActionBar(props: Props) {
  const quote = passageQuote(props.passage);
  const status = useAnnotationLibraryStatus(props.passage.url, quote);
  const card = status.data?.card;
  const isConnected = !!status.data?.isConnected;

  return (
    <Group gap={2} wrap="nowrap" role="toolbar" aria-label="Annotation">
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={card ? <IoMdCheckmark size={18} /> : <FiPlus size={18} />}
        onClick={props.onSave}
      >
        {card ? "Update" : "Save"}
      </Button>
      <Button
        variant="subtle"
        color={isConnected ? "green" : "gray"}
        radius={BUTTON_RADIUS}
        leftSection={<TbPlugConnected size={16} />}
        onClick={props.onConnect}
      >
        {isConnected ? "Connected" : "Connect"}
      </Button>
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={<FaRegNoteSticky size={14} />}
        // Not knowing whether you have a card yet could save a second one
        disabled={!status.data}
        onClick={props.onNote}
      >
        {card?.note ? "Edit note" : "Add note"}
      </Button>
      <Divider orientation="vertical" my={8} mx={4} />
      <Tooltip label="Share via Bluesky" withArrow withinPortal={false}>
        <ActionIcon
          component="a"
          href={blueskyShareHref(quote, props.passage.cid)}
          target="_blank"
          rel="noopener noreferrer"
          variant="subtle"
          color={BLUESKY_BLUE}
          size={36}
          radius={BUTTON_RADIUS}
          aria-label="Share via Bluesky"
        >
          <FaBluesky size={16} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}

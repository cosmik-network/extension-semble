import { Button, Divider, Group, Loader, Text } from "@mantine/core";
import { useEffect, useEffectEvent, useState } from "react";
import { BsCheck, BsExclamation } from "react-icons/bs";
import { FaBluesky, FaRegNoteSticky } from "react-icons/fa6";
import { LuUndo2 } from "react-icons/lu";
import { blueskyShareHref } from "../../../../lib/blueskyShareHref";
import { BUTTON_RADIUS } from "../SelectionToolbar";
import classes from "./AnnotationSavedBar.module.css";

const DISMISS_AFTER_MS = 4000;
const BLUESKY_BLUE = "#0085ff";

interface Props {
  quote: string;
  /** The saved passage's cid, once the save lands. */
  cid?: string;
  isSaved: boolean;
  /** The save didn't land; shown until the bar dismisses. */
  hasFailed: boolean;
  /** hasFailed because the PDS lacked a scope; the extension opened to reconnect. */
  reconnectNeeded?: boolean;
  isUndoing: boolean;
  onAddNote: () => void;
  onUndo: () => void;
  onDismiss: () => void;
}

export function AnnotationSavedBar(props: Props) {
  // Hover or focus holds the bar open so it never vanishes under the pointer
  const [isHeld, setIsHeld] = useState(false);
  const dismiss = useEffectEvent(props.onDismiss);
  // Undo may be deleting the page the post would link to
  const canShare = props.isSaved && !!props.cid && !props.isUndoing;

  const isSettled = props.isSaved || props.hasFailed;

  useEffect(() => {
    if (!isSettled || isHeld) return;
    const timeout = setTimeout(dismiss, DISMISS_AFTER_MS);
    return () => clearTimeout(timeout);
  }, [isSettled, isHeld]);

  return (
    <div
      className={classes.bar}
      role="toolbar"
      aria-label="Annotation"
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      <Group
        gap={6}
        wrap="nowrap"
        px="sm"
        c={props.isSaved ? "green" : props.hasFailed ? "red" : "dimmed"}
        aria-live="polite"
      >
        {props.isSaved ? (
          <BsCheck size={18} />
        ) : props.hasFailed ? (
          <BsExclamation size={18} />
        ) : (
          <Loader size={12} color="gray" />
        )}
        <Text size="sm" fw={600}>
          {props.isSaved
            ? "Saved"
            : props.reconnectNeeded
              ? "Reconnect needed"
              : props.hasFailed
                ? "Couldn't save"
                : "Saving…"}
        </Text>
      </Group>
      <Divider orientation="vertical" my={8} mx={4} />
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={<FaRegNoteSticky size={14} />}
        disabled={!props.isSaved}
        onClick={props.onAddNote}
      >
        Add note
      </Button>
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        disabled={!props.isSaved}
        leftSection={<LuUndo2 size={16} />}
        loading={props.isUndoing}
        onClick={props.onUndo}
      >
        Undo
      </Button>
      <Divider orientation="vertical" my={8} mx={4} />
      <Button
        component="a"
        // An anchor ignores disabled, so it gets no href until it can share
        href={canShare ? blueskyShareHref(props.quote, props.cid!) : undefined}
        target="_blank"
        rel="noopener noreferrer"
        variant="subtle"
        color={BLUESKY_BLUE}
        radius={BUTTON_RADIUS}
        disabled={!canShare}
        rightSection={<FaBluesky size={15} />}
      >
        Share via
      </Button>
    </div>
  );
}

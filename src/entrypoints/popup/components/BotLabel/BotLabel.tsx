import { ThemeIcon, Tooltip } from "@mantine/core";
import { RiRobot2Fill } from "react-icons/ri";

/** Marks an account that labels itself as a bot. */
export function BotLabel(props: { className?: string }) {
  return (
    <Tooltip label="Bot account">
      <ThemeIcon
        component="span"
        size="xs"
        variant="transparent"
        color="gray"
        pos="relative"
        role="img"
        aria-label="Bot account"
        className={props.className}
        // Centers it on the text when it sits inside a sentence
        style={{ verticalAlign: "middle" }}
      >
        <RiRobot2Fill size={14} />
      </ThemeIcon>
    </Tooltip>
  );
}

import { Spoiler, Text } from "@mantine/core";
import classes from "./AnnotationPassage.module.css";

// Four lines of sm text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 14 * 1.55;

/** The quoted passage, washed like a highlight, clamped with Read more. */
export function AnnotationPassage(props: { quote: string }) {
  return (
    <Spoiler
      maxHeight={CLAMPED_HEIGHT}
      showLabel="Read more"
      hideLabel="See less"
      classNames={{
        root: classes.root,
        content: classes.content,
        control: classes.control,
      }}
    >
      <Text c="bright" fz="sm">
        <span className={classes.mark}>{props.quote}</span>
      </Text>
    </Spoiler>
  );
}

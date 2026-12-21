import { Text } from "@mantine/core";
import { Clamped } from "./Clamped";
import classes from "./AnnotationPassage.module.css";

interface Props {
  quote: string;
  /** Cuts at this many lines, with no Read more */
  lineClamp?: number;
  /** Yellow for yours, blue for only others' */
  color?: "yellow" | "blue";
}

export function AnnotationPassage(props: Props) {
  const text = (
    <Text c="bright" fz="sm" lineClamp={props.lineClamp}>
      <span className={classes.mark} data-color={props.color}>
        {props.quote}
      </span>
    </Text>
  );
  return props.lineClamp ? text : <Clamped>{text}</Clamped>;
}

import { Spoiler } from "@mantine/core";
import type { ReactNode } from "react";
import classes from "./Clamped.module.css";

// A line of sm text, so the clamp never cuts through one
const LINE_HEIGHT = 14 * 1.55;

export function Clamped(props: {
  children: ReactNode;
  /** How many lines show before Read more; 4 by default. */
  lines?: number;
}) {
  return (
    <Spoiler
      maxHeight={(props.lines ?? 4) * LINE_HEIGHT}
      showLabel="Read more"
      hideLabel="See less"
      classNames={{
        root: classes.root,
        content: classes.content,
        control: classes.control,
      }}
    >
      {props.children}
    </Spoiler>
  );
}

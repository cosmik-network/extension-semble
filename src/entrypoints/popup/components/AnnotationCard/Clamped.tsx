import { Spoiler } from "@mantine/core";
import type { ReactNode } from "react";
import classes from "./Clamped.module.css";

// Four lines of sm text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 14 * 1.55;

export function Clamped(props: { children: ReactNode }) {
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
      {props.children}
    </Spoiler>
  );
}

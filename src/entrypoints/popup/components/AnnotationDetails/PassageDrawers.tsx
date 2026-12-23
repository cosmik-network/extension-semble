import { Box } from "@mantine/core";
import type { ReactNode } from "react";
import type { AnnotationPassage } from "../../../../lib/annotations";
import { BottomDrawer } from "../BottomDrawer";
import { ConnectPassageForm, SavePassageForm } from "../PassageForms";

interface Props {
  passage: AnnotationPassage;
  opened: "save" | "connect" | null;
  /** Kept from when it was opened, as saving would change it while closing. */
  saveTitle: string;
  onClose: () => void;
}

/** The passage's save and connect forms, in drawers like a page card's. */
export function PassageDrawers(props: Props) {
  return (
    <>
      <BottomDrawer
        title={props.saveTitle}
        size="90%"
        opened={props.opened === "save"}
        onClose={props.onClose}
      >
        <FormScroll>
          <SavePassageForm passage={props.passage} onClose={props.onClose} />
        </FormScroll>
      </BottomDrawer>
      <BottomDrawer
        title="Add connection"
        size="90%"
        opened={props.opened === "connect"}
        onClose={props.onClose}
      >
        <FormScroll>
          <ConnectPassageForm passage={props.passage} onClose={props.onClose} />
        </FormScroll>
      </BottomDrawer>
    </>
  );
}

/** The forms' pinned buttons offset the bottom padding. */
function FormScroll(props: { children: ReactNode }) {
  return (
    <Box
      flex={1}
      mih={0}
      pb={12}
      display="flex"
      style={{
        flexDirection: "column",
        overflowY: "auto",
        overscrollBehavior: "contain",
      }}
    >
      {props.children}
    </Box>
  );
}

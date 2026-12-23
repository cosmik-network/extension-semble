import { useState, type ReactNode } from "react";
import { Box, Drawer } from "@mantine/core";
import { ScopeMissingNotice } from "../ScopeMissingNotice";
import { DrawerBusyContext } from "./drawerBusy";

/**
 * Shared bottom-sheet shell for the URL-stat drawers (savers, collections) and
 * the save drawer: 75% height by default, rounded top corners, and a flex-column body so an InfiniteList
 * inside can fill and scroll it. It can't be dismissed while a form inside is
 * saving (see useDrawerBusy).
 */
export function BottomDrawer(props: {
  title: string;
  opened: boolean;
  onClose: () => void;
  /** Height; 75% unless the content needs more, "auto" to fit a short form. */
  size?: string;
  children: ReactNode;
}) {
  const [isBusy, setIsBusy] = useState(false);
  return (
    <Drawer
      opened={props.opened}
      onClose={props.onClose}
      title={props.title}
      position="bottom"
      size={props.size ?? "75%"}
      padding="xs"
      closeOnEscape={!isBusy}
      closeOnClickOutside={!isBusy}
      closeButtonProps={{ disabled: isBusy }}
      styles={{
        title: { fontWeight: 600 },
        content: {
          display: "flex",
          flexDirection: "column",
          // Mantine's own sizes can't fit the content
          ...(props.size === "auto" && { height: "auto" }),
          // Only the top corners: the bottom edge sits flush with the popup.
          borderRadius: "var(--mantine-radius-lg) var(--mantine-radius-lg) 0 0",
        },
        body: {
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      {/* The one at the top of the app is behind the drawer */}
      <Box flex="none">
        <ScopeMissingNotice />
      </Box>
      <DrawerBusyContext value={setIsBusy}>{props.children}</DrawerBusyContext>
    </Drawer>
  );
}

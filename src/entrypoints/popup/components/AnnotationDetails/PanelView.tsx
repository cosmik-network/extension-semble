import { ActionIcon, Box, Group, Stack, Text } from "@mantine/core";
import { useEffect, useRef, type ReactNode } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { useScrollFade } from "../../hooks/useScrollFade";

export function PanelView(props: {
  title: string;
  backLabel: string;
  onBack: () => void;
  /** Its buttons are pinned to the bottom edge, which then doesn't fade */
  hasPinnedFooter?: boolean;
  children: ReactNode;
}) {
  const { setViewport, maskImage, updateFade } = useScrollFade();
  const mask = props.hasPinnedFooter ? undefined : maskImage;
  // The button pressed to get here unmounted, so focus moves into the panel
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    if (panel?.contains(document.activeElement)) return;
    panel?.focus({ preventScroll: true });
  }, []);

  return (
    <Stack
      ref={panelRef}
      tabIndex={-1}
      gap="xs"
      h="100%"
      style={{ outline: "none" }}
    >
      <Group gap={6} wrap="nowrap" flex="none">
        <ActionIcon
          variant="subtle"
          color="gray"
          radius="xl"
          aria-label={props.backLabel}
          onClick={props.onBack}
        >
          <LuArrowLeft size={18} />
        </ActionIcon>
        <Text fz="sm" fw={600} c="bright" truncate>
          {props.title}
        </Text>
      </Group>
      {/* Not a ScrollArea, which wide rows would widen. The forms' pinned
          buttons offset its bottom padding. */}
      <Box
        ref={setViewport}
        flex={1}
        mih={0}
        pb={12}
        onScroll={updateFade}
        style={{
          overflowY: "auto",
          overscrollBehavior: "contain",
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      >
        <div>{props.children}</div>
      </Box>
    </Stack>
  );
}

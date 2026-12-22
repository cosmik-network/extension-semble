import { Box, Button, Stack, Text } from "@mantine/core";
import type { IconType } from "react-icons";

export interface EmptyStateProps {
  icon: IconType;
  /** What's empty. */
  message: string;
  /** What belongs here, or how to fill it. */
  description?: string;
  /** The way out, where there isn't already a button for it on screen. */
  action?: { label: string; onClick: () => void };
}

/**
 * Centered icon + message shown when a list has nothing in it — the web app's
 * SembleEmptyTab, restyled to the extension's dimmed small-text look.
 */
export function EmptyState(props: EmptyStateProps) {
  return (
    <Stack gap={4} align="center" my="auto">
      <Box c="dimmed" lh={1}>
        <props.icon size={28} aria-hidden />
      </Box>
      <Text fz="sm" fw={600} c="dimmed" ta="center" maw={240}>
        {props.message}
      </Text>
      {props.description && (
        <Text fz="xs" c="dimmed" ta="center" maw={240}>
          {props.description}
        </Text>
      )}
      {props.action && (
        <Button
          variant="light"
          color="gray"
          size="xs"
          mt="xs"
          onClick={props.action.onClick}
        >
          {props.action.label}
        </Button>
      )}
    </Stack>
  );
}

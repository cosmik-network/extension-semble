import { Box, Group, SegmentedControl } from "@mantine/core";
import type { ReactNode } from "react";

export type AnnotationAuthorScope = "all" | "mine" | "others";

/** The colour of the page's strokes, so the filter doubles as their key. */
function Swatch(props: { color: string; children: ReactNode }) {
  return (
    <Group gap={6} wrap="nowrap" justify="center">
      <Box aria-hidden w={8} h={8} bdrs={2} bg={props.color} flex="none" />
      {props.children}
    </Group>
  );
}

const SCOPES: { value: AnnotationAuthorScope; label: ReactNode }[] = [
  { value: "all", label: "All" },
  {
    value: "mine",
    label: (
      <Swatch color="light-dark(var(--mantine-color-yellow-3), var(--mantine-color-yellow-4))">
        Mine
      </Swatch>
    ),
  },
  { value: "others", label: <Swatch color="blue.3">Others</Swatch> },
];

interface Props {
  value: AnnotationAuthorScope;
  onChange: (value: AnnotationAuthorScope) => void;
  disabled?: boolean;
}

export function AnnotationAuthorFilter(props: Props) {
  return (
    <SegmentedControl
      aria-label="Show annotations"
      size="xs"
      radius="xl"
      flex="none"
      data={SCOPES}
      value={props.value}
      disabled={props.disabled}
      onChange={(value) => props.onChange(value as AnnotationAuthorScope)}
    />
  );
}

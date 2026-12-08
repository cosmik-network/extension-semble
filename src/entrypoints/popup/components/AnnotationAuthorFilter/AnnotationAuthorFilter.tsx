import { Button, Group } from "@mantine/core";

export type AnnotationAuthorScope = "everyone" | "mine";

const SCOPES: { value: AnnotationAuthorScope; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "mine", label: "Mine" },
];

interface Props {
  value: AnnotationAuthorScope;
  onChange: (value: AnnotationAuthorScope) => void;
  /** Disables "Mine" until the signed-in user's id is known. */
  mineDisabled?: boolean;
}

/**
 * Single-select author filter for the Annotations tab: every annotator's
 * cards, or only the signed-in user's. Styled like UrlTypeFilter.
 */
export function AnnotationAuthorFilter(props: Props) {
  return (
    <Group gap="xxs" wrap="nowrap" style={{ flexShrink: 0 }}>
      {SCOPES.map((scope) => {
        const active = props.value === scope.value;
        return (
          <Button
            key={scope.value}
            size="xs"
            color={active ? "lime" : "gray"}
            variant={active ? "filled" : "light"}
            aria-pressed={active}
            disabled={scope.value === "mine" && props.mineDisabled}
            onClick={() => props.onChange(scope.value)}
          >
            {scope.label}
          </Button>
        );
      })}
    </Group>
  );
}

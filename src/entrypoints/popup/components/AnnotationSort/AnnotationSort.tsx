import { Button, Group, Scroller } from "@mantine/core";
import type {
  AnnotationSortField,
  SortOrder,
} from "../../../../lib/annotations";

export interface AnnotationSortValue {
  sortBy: AnnotationSortField;
  sortOrder: SortOrder;
}

/** The useful sorts the annotations-for-URL endpoint offers. */
export const ANNOTATION_SORTS = [
  { key: "newest", label: "Newest", sortBy: "createdAt", sortOrder: "desc" },
  { key: "oldest", label: "Oldest", sortBy: "createdAt", sortOrder: "asc" },
  {
    key: "recent",
    label: "Recent activity",
    sortBy: "updatedAt",
    sortOrder: "desc",
  },
  {
    key: "mostSaved",
    label: "Most saved",
    sortBy: "libraryCount",
    sortOrder: "desc",
  },
] as const satisfies readonly (AnnotationSortValue & {
  key: string;
  label: string;
})[];

export type AnnotationSortKey = (typeof ANNOTATION_SORTS)[number]["key"];

interface Props {
  value: AnnotationSortKey;
  onChange: (value: AnnotationSortKey) => void;
}

/** Single-select sort for the Annotations tab, styled like UrlTypeFilter. */
export function AnnotationSort(props: Props) {
  // Must not flex-shrink, or overflowing content (e.g. skeletons) collapses it.
  return (
    <Scroller style={{ flexShrink: 0 }}>
      <Group gap="xxs" wrap="nowrap">
        {ANNOTATION_SORTS.map((option) => (
          <Button
            key={option.key}
            size="xs"
            color={props.value === option.key ? "lime" : "gray"}
            variant={props.value === option.key ? "filled" : "light"}
            aria-pressed={props.value === option.key}
            onClick={() => props.onChange(option.key)}
          >
            {option.label}
          </Button>
        ))}
      </Group>
    </Scroller>
  );
}

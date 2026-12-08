import { Button, Menu } from "@mantine/core";
import { FiCheck, FiChevronDown } from "react-icons/fi";
import { LuArrowDownUp } from "react-icons/lu";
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

/**
 * Single-select sort for the Annotations tab: a compact menu button that sits
 * at the trailing end of the tab's toolbar, after the author filter.
 */
export function AnnotationSort(props: Props) {
  const current = ANNOTATION_SORTS.find((option) => option.key === props.value)!;
  return (
    <Menu shadow="sm" position="bottom-end">
      <Menu.Target>
        <Button
          size="xs"
          variant="subtle"
          color="gray"
          leftSection={<LuArrowDownUp size={14} />}
          rightSection={<FiChevronDown size={14} />}
          aria-label={`Sort: ${current.label}`}
          style={{ flexShrink: 0 }}
        >
          {current.label}
        </Button>
      </Menu.Target>

      <Menu.Dropdown>
        {ANNOTATION_SORTS.map((option) => {
          const active = option.key === props.value;
          return (
            <Menu.Item
              key={option.key}
              role="menuitemradio"
              aria-checked={active}
              fw={active ? 600 : undefined}
              rightSection={active ? <FiCheck size={14} /> : undefined}
              onClick={() => props.onChange(option.key)}
            >
              {option.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}

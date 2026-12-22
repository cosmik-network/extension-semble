import { Button, Menu } from "@mantine/core";
import { BiChevronDown } from "react-icons/bi";
import { IoMdCheckmark } from "react-icons/io";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: FilterOption<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
}

/** A filter in the search dropdown's footer: a pill opening its choices. */
export function FilterMenu<T extends string>(props: Props<T>) {
  const current =
    props.options.find((option) => option.value === props.value) ??
    props.options[0];

  return (
    <Menu
      position="top-start"
      withinPortal={false}
      shadow="sm"
      radius="lg"
      alignItemsLabels="none"
    >
      <Menu.Target>
        <Button
          data-filter-control
          disabled={props.disabled}
          // Escape here closes the search, not the drawer around it
          data-mantine-stop-propagation
          size="compact-sm"
          h={28}
          variant="light"
          color="gray"
          c="bright"
          radius="xl"
          rightSection={<BiChevronDown size={16} />}
          aria-label={`${props.label}: ${current?.label}`}
        >
          {current?.label}
        </Button>
      </Menu.Target>
      <Menu.Dropdown miw={160}>
        <Menu.Label>{props.label}</Menu.Label>
        <Menu.RadioGroup
          value={props.value}
          onChange={(value) => props.onChange(value as T)}
        >
          {props.options.map((option) => (
            <Menu.RadioItem
              key={option.value}
              value={option.value}
              closeMenuOnClick
              // The checkmark sits on the right instead
              styles={{ itemIndicator: { display: "none" } }}
              rightSection={
                option.value === props.value ? <IoMdCheckmark /> : null
              }
            >
              {option.label}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

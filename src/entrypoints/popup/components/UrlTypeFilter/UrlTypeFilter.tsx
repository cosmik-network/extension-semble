import { useState } from "react";
import { Button, Group, Popover } from "@mantine/core";
import { upperFirst } from "@mantine/hooks";
import { BiChevronDown } from "react-icons/bi";
import { FaAsterisk } from "react-icons/fa";
import { URL_TYPES, type UrlType } from "../../../../lib/library";
import { URL_TYPE_ICONS } from "./urlTypeIcons";

interface UrlTypeFilterProps {
  value: UrlType | null;
  onChange: (value: UrlType | null) => void;
}

/**
 * Single-select content-type filter, like the web app's; `null` ("All types")
 * clears it. Shared by the Related and Search tabs.
 */
export function UrlTypeFilter(props: UrlTypeFilterProps) {
  const [opened, setOpened] = useState(false);
  const SelectedIcon = props.value ? URL_TYPE_ICONS[props.value] : FaAsterisk;

  function select(value: UrlType | null) {
    props.onChange(value);
    setOpened(false);
  }

  // Must not flex-shrink, or overflowing content (e.g. skeletons) collapses it.
  return (
    <Group gap="xxs" wrap="nowrap" style={{ flexShrink: 0 }}>
      <Popover
        opened={opened}
        onChange={setOpened}
        position="bottom-start"
        shadow="sm"
        radius="lg"
        trapFocus
        returnFocus
      >
        <Popover.Target>
          <Button
            size="xs"
            variant="light"
            color="gray"
            c={props.value ? "bright" : undefined}
            radius="xl"
            leftSection={<SelectedIcon />}
            rightSection={<BiChevronDown size={16} />}
            aria-label={`Type: ${props.value ? upperFirst(props.value) : "All types"}`}
            onClick={() => setOpened((current) => !current)}
          >
            {props.value ? upperFirst(props.value) : "All types"}
          </Button>
        </Popover.Target>

        <Popover.Dropdown maw={300} p="xs">
          <Group gap={6}>
            {[null, ...URL_TYPES].map((type) => {
              const Icon = type ? URL_TYPE_ICONS[type] : FaAsterisk;
              return (
                <Button
                  key={type ?? "all"}
                  size="xs"
                  color="lime"
                  variant={props.value === type ? "filled" : "light"}
                  radius="xl"
                  leftSection={<Icon />}
                  aria-pressed={props.value === type}
                  onClick={() => select(type)}
                >
                  {type ? upperFirst(type) : "All types"}
                </Button>
              );
            })}
          </Group>
        </Popover.Dropdown>
      </Popover>

      {props.value && (
        <Button
          size="xs"
          variant="light"
          color="red"
          radius="xl"
          onClick={() => select(null)}
        >
          Clear filters
        </Button>
      )}
    </Group>
  );
}

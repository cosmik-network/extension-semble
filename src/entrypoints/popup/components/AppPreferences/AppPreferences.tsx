import { Group, Stack, Switch, Text, UnstyledButton } from "@mantine/core";
import { useOpenMode, useStoredValue } from "../../../../lib/hooks";
import { followTabsStore } from "../../../../lib/followTabs";
import type { OpenMode } from "../../../../lib/openMode";
import { canUseSidePanel } from "../../../../lib/sidepanel";
import classes from "./AppPreferences.module.css";

interface ModeOptionProps {
  label: string;
  mode: OpenMode;
  checked: boolean;
  onSelect: (mode: OpenMode) => void;
}

/**
 * One selectable card: a mini browser sketch showing where the extension UI
 * opens (a box under the toolbar icon, or a panel docked at the side).
 */
function ModeOption(props: ModeOptionProps) {
  return (
    <UnstyledButton
      role="radio"
      p={"xs"}
      aria-checked={props.checked}
      data-checked={props.checked || undefined}
      className={classes.option}
      onClick={() => props.onSelect(props.mode)}
    >
      <div className={classes.frame}>
        <div className={classes.toolbar} />
        <div className={classes.toolbarIcon} />
        <div
          className={props.mode === "popup" ? classes.popup : classes.panel}
        />
      </div>
      <Text fz="xs" fw={500} ta="center" mt={6}>
        {props.label}
      </Text>
    </UnstyledButton>
  );
}

/**
 * Whether clicking the toolbar icon opens the popup or the side panel
 * (Chrome) / sidebar (Firefox). Hidden where neither is supported.
 */
export function AppPreferences() {
  const [mode, setMode] = useOpenMode();
  const [follow, setFollow] = useStoredValue(followTabsStore, "auto");

  if (!canUseSidePanel()) return null;

  return (
    <Stack gap="lg">
      <Stack gap={6}>
        <Text fz="sm" id="display-mode-label">
          Choose what opens when you click Semble's icon in the toolbar.
        </Text>
        <Group
          gap="xs"
          grow
          role="radiogroup"
          aria-labelledby="display-mode-label"
        >
          <ModeOption
            label="Popup"
            mode="popup"
            checked={mode === "popup"}
            onSelect={setMode}
          />
          <ModeOption
            label="Side panel"
            mode="sidepanel"
            checked={mode === "sidepanel"}
            onSelect={setMode}
          />
        </Group>
        <Text fz="xs" c="dimmed">
          You can move the side panel to the left or right in your browser's
          settings.
        </Text>
      </Stack>
      {mode === "sidepanel" && (
        <Switch
          labelPosition="left"
          label="Update when you switch pages"
          description="When this is off, the side panel stays on the same page until you press Update."
          checked={follow === "auto"}
          onChange={(e) =>
            setFollow(e.currentTarget.checked ? "auto" : "manual")
          }
          styles={{ body: { justifyContent: "space-between" } }}
        />
      )}
    </Stack>
  );
}

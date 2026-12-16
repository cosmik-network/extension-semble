import { Group, SegmentedControl, Stack, Text, UnstyledButton } from "@mantine/core";
import { useOpenMode, useStoredValue } from "../../../../lib/hooks";
import { followTabsStore, type FollowTabs } from "../../../../lib/followTabs";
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
      {mode === "sidepanel" && (
        <Stack gap={6} mt="xs">
          <Text fz="sm" id="follow-tabs-label">
            When you switch pages, the side panel can update by itself or wait
            until you press Update.
          </Text>
          <SegmentedControl
            size="xs"
            aria-labelledby="follow-tabs-label"
            value={follow}
            onChange={(value) => setFollow(value as FollowTabs)}
            data={[
              { label: "Update automatically", value: "auto" },
              { label: "Update manually", value: "manual" },
            ]}
          />
        </Stack>
      )}
      <Text fz="xs" c="dimmed">
        You can move the side panel to the left or right in your browser's
        settings.
      </Text>
    </Stack>
  );
}

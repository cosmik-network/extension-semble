import {
  Group,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  UnstyledButton,
  useMantineColorScheme,
  type MantineColorScheme,
} from "@mantine/core";
import type { IconType } from "react-icons";
import {
  MdOutlineDarkMode,
  MdOutlineLightMode,
  MdOutlineSmartphone,
} from "react-icons/md";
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

const THEMES: { value: MantineColorScheme; label: string; icon: IconType }[] = [
  { value: "light", label: "Light", icon: MdOutlineLightMode },
  { value: "dark", label: "Dark", icon: MdOutlineDarkMode },
  { value: "auto", label: "Auto", icon: MdOutlineSmartphone },
];

function ThemePreference() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  return (
    <Stack gap={6}>
      <Text fz="sm" id="theme-label">
        Theme
      </Text>
      <SegmentedControl
        aria-labelledby="theme-label"
        fullWidth
        value={colorScheme}
        onChange={setColorScheme}
        data={THEMES.map((theme) => ({
          value: theme.value,
          label: (
            <Group gap={6} justify="center" wrap="nowrap">
              <theme.icon aria-hidden />
              {theme.label}
            </Group>
          ),
        }))}
      />
    </Stack>
  );
}

/**
 * Whether clicking the toolbar icon opens the popup or the side panel
 * (Chrome) / sidebar (Firefox).
 */
function OpenModePreference() {
  const [mode, setMode] = useOpenMode();
  const [follow, setFollow] = useStoredValue(followTabsStore, "auto");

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

/** The Display page. */
export function AppPreferences() {
  return (
    <Stack gap="lg">
      <ThemePreference />
      {canUseSidePanel() && <OpenModePreference />}
    </Stack>
  );
}

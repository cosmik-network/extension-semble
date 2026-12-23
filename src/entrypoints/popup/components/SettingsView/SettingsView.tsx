import {
  ActionIcon,
  Avatar,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  UnstyledButton,
  useMantineColorScheme,
} from "@mantine/core";
import { upperFirst } from "@mantine/hooks";
import { Fragment, useEffect, useRef } from "react";
import type { IconType } from "react-icons";
import {
  FiArrowLeft,
  FiChevronRight,
  FiEdit3,
  FiLayout,
  FiSlash,
} from "react-icons/fi";
import { blockedSitesStore } from "../../../../lib/annotationSettings";
import {
  useAnnotationAccess,
  useOpenMode,
  useStoredValue,
} from "../../../../lib/hooks";
import { useMyProfile } from "../../../../lib/queries";
import { canUseSidePanel } from "../../../../lib/sidepanel";
import { AccountSettings } from "../AccountSettings";
import { AnnotationSettings } from "../AnnotationSettings";
import { AppPreferences } from "../AppPreferences";
import { BlockedSites } from "../BlockedSites";
import classes from "./SettingsView.module.css";

export type SettingsSection = "account" | "general" | "annotations" | "sites";

/** Page titles, which the index rows that open them repeat. */
const TITLES: Record<SettingsSection, string> = {
  account: "Account",
  general: "Display",
  annotations: "Annotations",
  sites: "Turn off Semble On",
};

const ICONS: Record<Exclude<SettingsSection, "account">, IconType> = {
  general: FiLayout,
  annotations: FiEdit3,
  sites: FiSlash,
};

const NO_SITES: string[] = [];

const ROW_ICON_SIZE = 28;
const ROW_GLYPH_SIZE = 16;
/** Feather's 24px grid scales its stroke: this renders 2px at 16px. */
const ROW_GLYPH_STROKE = (2 * 24) / ROW_GLYPH_SIZE;

const Chevron = () => (
  <FiChevronRight
    size={16}
    color="var(--mantine-color-dimmed)"
    aria-hidden
    style={{ flexShrink: 0 }}
  />
);

function RowIcon(props: { icon: IconType }) {
  return (
    <ThemeIcon
      variant="light"
      color="gray"
      size={ROW_ICON_SIZE}
      radius="md"
      style={{ flexShrink: 0 }}
    >
      <props.icon
        size={ROW_GLYPH_SIZE}
        strokeWidth={ROW_GLYPH_STROKE}
        aria-hidden
      />
    </ThemeIcon>
  );
}

/**
 * The settings index: an account card, then one card of preferences, each
 * row naming a page with its current value on the right.
 */
function SettingsIndex(props: { onSelect: (section: SettingsSection) => void }) {
  const profile = useMyProfile().data;
  const [openMode] = useOpenMode();
  const { colorScheme } = useMantineColorScheme();
  const hasAnnotationAccess = useAnnotationAccess();
  const [sites] = useStoredValue(blockedSitesStore, NO_SITES);

  const rows: {
    section: Exclude<SettingsSection, "account">;
    value: string;
  }[] = [
    {
      section: "general",
      value: !canUseSidePanel()
        ? upperFirst(colorScheme)
        : openMode === "sidepanel"
          ? "Side panel"
          : "Popup",
    },
    {
      section: "annotations",
      // The page's master switch: the site access they run on
      value: hasAnnotationAccess === false ? "Off" : "On",
    },
    {
      section: "sites",
      value:
        sites.length === 0
          ? "None"
          : `${sites.length} ${sites.length === 1 ? "site" : "sites"}`,
    },
  ];

  return (
    <Stack gap="lg">
      <Paper withBorder radius="lg">
        <UnstyledButton
          className={classes.row}
          p="xs"
          onClick={() => props.onSelect("account")}
        >
          <Group gap="sm" wrap="nowrap">
            <Avatar src={profile?.avatarUrl} name={profile?.name} size={40} />
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
              <Text fw={600} truncate>
                {profile?.name || profile?.handle || TITLES.account}
              </Text>
              <Text fz="sm" c="dimmed" truncate>
                {profile ? `@${profile.handle}` : "API key"}
              </Text>
            </Stack>
            <Chevron />
          </Group>
        </UnstyledButton>
      </Paper>

      <Stack gap={6}>
        <Text
          component="h3"
          id="settings-preferences"
          fz="xs"
          fw={600}
          c="dimmed"
          tt="uppercase"
          px="sm"
          className={classes.groupLabel}
        >
          Preferences
        </Text>
        <Paper
          withBorder
          radius="lg"
          role="group"
          aria-labelledby="settings-preferences"
        >
          {rows.map((row, i) => (
            <Fragment key={row.section}>
              {i > 0 && <Divider />}
              <UnstyledButton
                className={classes.row}
                p="xs"
                onClick={() => props.onSelect(row.section)}
              >
                <Group gap="sm" wrap="nowrap">
                  <RowIcon icon={ICONS[row.section]} />
                  <Text fz="sm" fw={500} style={{ flex: 1, minWidth: 0 }}>
                    {TITLES[row.section]}
                  </Text>
                  <Text fz="sm" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                    {row.value}
                  </Text>
                  <Chevron />
                </Group>
              </UnstyledButton>
            </Fragment>
          ))}
        </Paper>
      </Stack>
    </Stack>
  );
}

interface Props {
  /** The open page; null shows the index. */
  section: SettingsSection | null;
  onSectionChange: (section: SettingsSection | null) => void;
  /** Fires after the API key is removed (Log out). */
  onCleared?: () => void;
  /** Show a back arrow by the page title (where no header provides one). */
  withBackButton?: boolean;
}

/**
 * Settings, split into pages: an index of sections, each opening its own
 * page. The open page is controlled, so the popup's header back arrow can
 * return to the index.
 */
export function SettingsView(props: Props) {
  const section = props.section;

  // Opening or leaving a page removes the control that had focus; move it to
  // the new page's title, so keyboard and screen-reader users land there.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    titleRef.current?.focus({ preventScroll: true });
  }, [section]);

  return (
    <Stack gap="md">
      <Group gap="xs" wrap="nowrap">
        {props.withBackButton && section && (
          <ActionIcon
            variant="subtle"
            color="gray"
            radius="xl"
            aria-label="Back to settings"
            onClick={() => props.onSectionChange(null)}
          >
            <FiArrowLeft size={18} aria-hidden />
          </ActionIcon>
        )}
        <Text
          component="h2"
          ref={titleRef}
          tabIndex={-1}
          fw={600}
          fz="lg"
          style={{ outline: "none" }}
        >
          {section ? TITLES[section] : "Settings"}
        </Text>
      </Group>

      {section === null && <SettingsIndex onSelect={props.onSectionChange} />}
      {section === "account" && <AccountSettings onCleared={props.onCleared} />}
      {section === "general" && <AppPreferences />}
      {section === "annotations" && <AnnotationSettings />}
      {section === "sites" && <BlockedSites />}
    </Stack>
  );
}

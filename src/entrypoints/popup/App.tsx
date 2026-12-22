import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Space,
  Stack,
  Text,
  useComputedColorScheme,
} from "@mantine/core";
import { isSupportedUrl } from "../../lib/activeTab";
import { describeError, isAuthError } from "../../lib/errors";
import { annotationPromptDismissedStore } from "../../lib/annotationAccess";
import {
  useAnnotationAccess,
  useApiKey,
  useSaveAllJob,
  useStoredValue,
} from "../../lib/hooks";
import {
  queryKeys,
  useMyCollections,
  useMyProfile,
  useUnreadCount,
  useUrlState,
} from "../../lib/queries";
import {
  confirmSaveAll,
  dismissSaveAllJob,
  requestSaveAllRetry,
} from "../../lib/saveAllTabs";
import type { PassageFocus } from "../../lib/passageFocus";
import { useActiveTabUrl } from "./hooks/useActiveTabUrl";
import { usePassageFocus } from "./hooks/usePassageFocus";
import { usePopupMaxHeight } from "./hooks/usePopupMaxHeight";
import { ApiKeyForm } from "./components/ApiKeyForm";
import { NotificationsView } from "./components/NotificationsView";
import { AnnotationsIntro } from "./components/AnnotationsIntro";
import { AppHeader } from "./components/AppHeader";
import { MainTabs } from "./components/MainTabs";
import { SaveAllConfirm } from "./components/SaveAllConfirm";
import { SaveAllProgress } from "./components/SaveAllProgress";
import { ScopeMissingNotice } from "./components/ScopeMissingNotice";
import { SearchTab } from "./components/SearchTab";
import {
  SettingsView,
  type SettingsSection,
} from "./components/SettingsView";
import headerBg from "../../assets/semble-header-bg.webp";
import headerBgDark from "../../assets/semble-header-bg-dark.webp";

type Phase = "loading" | "no-key" | "unsupported" | "error" | "ready";

function App(props: { surface?: "popup" | "sidepanel" }) {
  const surface = props.surface ?? "popup";
  const [view, setView] = useState<
    "main" | "search" | "notifications" | "settings"
  >("main");
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection | null>(null);

  const openSettings = () => {
    setSettingsSection(null);
    setView("settings");
  };

  const tabUrl = useActiveTabUrl(surface);
  // A clicked highlight brings the side panel back to the page's main view
  const passageFocus = usePassageFocus();
  const focusedAt = passageFocus?.at;
  useEffect(() => {
    if (focusedAt !== undefined) setView("main");
  }, [focusedAt]);
  const profile = useMyProfile();
  const hasKey = !!useApiKey();
  const unreadCount = useUnreadCount({ poll: surface === "sidepanel" });
  const saveAllJob = useSaveAllJob();
  const queryClient = useQueryClient();

  // A bulk save runs in the background, so the popup's cached URL state goes
  // stale afterward (the main view would still show "Add to library").
  // Dismissing the summary revalidates it, so the active tab reflects its new
  // saved state when the main view returns.
  function dismissSaveAll() {
    dismissSaveAllJob();
    void queryClient.invalidateQueries({ queryKey: queryKeys.urlState.all });
  }

  const supported = isSupportedUrl(tabUrl.data ?? undefined);
  const url = supported ? tabUrl.data! : "";

  // Disabled (and left pending) until the URL is known and a key exists.
  const urlState = useUrlState(url);
  const collections = useMyCollections();

  const phase: Phase = !hasKey
    ? "no-key"
    : tabUrl.isPending
      ? "loading"
      : !supported
        ? "unsupported"
        : // A failed refresh of the collections keeps the ones it had: leaving
          // the main view would drop what's being typed there
          urlState.isError || (collections.isError && !collections.data)
          ? "error"
          : urlState.isPending || collections.isPending
            ? "loading"
            : "ready";

  // A definite height is required for the inner scroll regions to bound and
  // scroll. The side panel always fills its window; in the popup, loading/ready
  // and the search view share one height so it doesn't jump, while shorter
  // states (sign-in, unsupported, error) size to content. The shared height is
  // measured, not fixed: Firefox clips the popup to the room below the toolbar
  // without telling the document (see usePopupMaxHeight).
  const sidepanel = surface === "sidepanel";
  const popupHeight = usePopupMaxHeight(!sidepanel);
  // A bulk save takes over the main view with its own progress UI.
  const showProgress = !!saveAllJob && hasKey && view === "main";
  // Annotations need site access, asked for here rather than at install,
  // until it's granted or put off. Dismissed until storage answers, so the
  // offer doesn't flash for someone who already said Not now.
  const hasAnnotationAccess = useAnnotationAccess();
  const [isIntroDismissed] = useStoredValue(
    annotationPromptDismissedStore,
    true,
  );
  const showIntro =
    hasKey &&
    view === "main" &&
    !showProgress &&
    hasAnnotationAccess === false &&
    !isIntroDismissed;
  const showNotifications = view === "notifications" && hasKey;
  // Search and notifications share the tall, scrollable height; settings sizes to
  // its content.
  const fixedHeight =
    view === "search" ||
    showNotifications ||
    showIntro ||
    showProgress ||
    (view === "main" && (phase === "loading" || phase === "ready"));

  return (
    <Card
      w={sidepanel ? "100%" : 360}
      p="xs"
      radius={sidepanel ? 0 : "xs"}
      style={{
        position: "relative",
        // Own stacking context so the banner's negative z-index stays scoped
        // (above the card background, below the content).
        zIndex: 0,
        display: "flex",
        flexDirection: "column",
        height: sidepanel ? "100vh" : fixedHeight ? popupHeight : undefined,
        // Short, signed-in states (unsupported/error/settings) size to content,
        // which can be too short for the profile-menu dropdown — reserve room so
        // it opens downward instead of being clipped by the popup window. Keyed
        // on `hasKey` to match when the header actually renders the menu.
        minHeight: !sidepanel && !fixedHeight && hasKey ? 300 : undefined,
      }}
    >
      <Banner />

      <AppHeader
        view={view}
        unreadCount={unreadCount.data ?? 0}
        onOpenNotifications={() => setView("notifications")}
        onOpenSearch={() => setView("search")}
        onOpenSettings={openSettings}
        // From a settings page, back returns to the settings index
        onBack={() =>
          view === "settings" && settingsSection
            ? setSettingsSection(null)
            : setView("main")
        }
        profile={profile.data}
        hasKey={hasKey}
      />

      <Space h="md" />

      <ScopeMissingNotice />

      {tabUrl.pendingUrl !== undefined && view === "main" && (
        <Alert color="gray" variant="light" p="xs" mb="sm">
          <Group justify="space-between" wrap="nowrap" gap="xs">
            <Text size="xs">You moved to another page.</Text>
            <Button size="compact-xs" onClick={tabUrl.refresh}>
              Update
            </Button>
          </Group>
        </Alert>
      )}

      {view === "search" ? (
        <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
          <SearchTab active />
        </Stack>
      ) : showNotifications ? (
        <NotificationsView />
      ) : view === "settings" && hasKey ? (
        <SettingsView
          section={settingsSection}
          onSectionChange={setSettingsSection}
          onCleared={() => setView("main")}
        />
      ) : showIntro ? (
        <AnnotationsIntro />
      ) : showProgress && saveAllJob!.status === "confirm" ? (
        <SaveAllConfirm
          // Remount per request so the checkboxes reset to all-selected.
          key={saveAllJob!.updatedAt}
          candidates={saveAllJob!.candidates}
          onConfirm={confirmSaveAll}
          onCancel={dismissSaveAllJob}
        />
      ) : showProgress ? (
        <SaveAllProgress
          job={saveAllJob!}
          onRetry={requestSaveAllRetry}
          onDismiss={dismissSaveAll}
        />
      ) : (
        <MainContent
          phase={phase}
          url={url}
          urlState={urlState}
          collections={collections}
          passageFocus={passageFocus}
          onOpenSettings={openSettings}
        />
      )}
    </Card>
  );
}

interface MainContentProps {
  phase: Phase;
  url: string;
  urlState: ReturnType<typeof useUrlState>;
  collections: ReturnType<typeof useMyCollections>;
  /** The passage a page click asked to see */
  passageFocus: PassageFocus | null;
  /** Opens the settings view, where a rejected key can be replaced. */
  onOpenSettings: () => void;
}

/** The non-search ("main") body: one block per {@link Phase}. */
function MainContent(props: MainContentProps) {
  const { phase, urlState, collections } = props;

  if (phase === "loading") return <LoadingState />;

  if (phase === "no-key") return <ApiKeyForm />;

  if (phase === "unsupported") {
    return (
      <Text size="sm" c="dimmed">
        This page can't be saved to Semble. Open a regular web page and try
        again.
      </Text>
    );
  }

  if (phase === "error") {
    // Either query can be the one that hit the rejection, and the other may
    // have failed for an unrelated reason.
    const description = describeError(urlState.error ?? collections.error);
    // A scope-missing rejection is owned by the reconnect notice at the top —
    // this section renders nothing for it.
    if (!description) return null;
    const rejected =
      isAuthError(urlState.error) || isAuthError(collections.error);
    return (
      <Stack gap="xs">
        <Alert color="red" variant="light">
          {description}
        </Alert>
        {/* A rejected key can't be retried into working — lead with the way
            out, and demote Retry to the off chance it was a blip. */}
        {rejected && <Button onClick={props.onOpenSettings}>Reconnect</Button>}
        <Button
          variant={rejected ? "subtle" : "light"}
          color={rejected ? "gray" : undefined}
          onClick={() => {
            void urlState.refetch();
            void collections.refetch();
          }}
        >
          Retry
        </Button>
      </Stack>
    );
  }

  // "ready" — both queries have resolved.
  if (!urlState.data || !collections.data) return null;
  return (
    <MainTabs
      url={props.url}
      urlState={urlState.data}
      collections={collections.data}
      passageFocus={props.passageFocus}
    />
  );
}

/** Decorative banner pinned to the top, sitting under all the content. */
function Banner() {
  // getInitialValueInEffect: false so the first paint already matches the OS
  // scheme (no light-image flash before hydration).
  const scheme = useComputedColorScheme("light", {
    getInitialValueInEffect: false,
  });
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 76,
        zIndex: -1,
        backgroundImage: `url(${scheme === "dark" ? headerBgDark : headerBg})`,
        opacity: 0.5,
        // `cover` keeps the image's aspect ratio and crops the overflow.
        backgroundSize: "cover",
        backgroundPosition: "center top",
        backgroundRepeat: "no-repeat",
        borderTopLeftRadius: "var(--mantine-radius-xs)",
        borderTopRightRadius: "var(--mantine-radius-xs)",
        // Fade the bottom edge into the card background.
        maskImage: "linear-gradient(to bottom, #000 45%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 45%, transparent)",
      }}
    />
  );
}

/** Loading state: centered loader. */
function LoadingState() {
  return (
    <Center style={{ flex: 1 }}>
      <Stack align="center" gap="sm">
        <Loader size="sm" color="gray" />
        <Text fw={600} fz="sm" c="gray">
          Connecting...
        </Text>
      </Stack>
    </Center>
  );
}

export default App;

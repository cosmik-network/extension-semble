import "@mantine/core/styles/baseline.css";
import "@mantine/core/styles/default-css-variables.css";
import "@mantine/core/styles/global.css";
import "@mantine/core/styles/UnstyledButton.css";
import "@mantine/core/styles/Button.css";
import "@mantine/core/styles/Popover.css";
import "@mantine/core/styles/Loader.css";
import "@mantine/core/styles/Divider.css";
import "@mantine/core/styles/Group.css";
import "@mantine/core/styles/Stack.css";
import "@mantine/core/styles/Text.css";
import "@mantine/core/styles/Input.css";
import "@mantine/core/styles/InlineInput.css";
import "@mantine/core/styles/Checkbox.css";
// The annotation cards on the page (and the popup components they reuse)
import "@mantine/core/styles/ActionIcon.css";
import "@mantine/core/styles/Anchor.css";
import "@mantine/core/styles/Alert.css";
import "@mantine/core/styles/Avatar.css";
import "@mantine/core/styles/Badge.css";
import "@mantine/core/styles/Paper.css";
import "@mantine/core/styles/Card.css";
import "@mantine/core/styles/Center.css";
import "@mantine/core/styles/CheckboxCard.css";
import "@mantine/core/styles/CheckboxIndicator.css";
import "@mantine/core/styles/CloseButton.css";
import "@mantine/core/styles/Combobox.css";
import "@mantine/core/styles/Image.css";
import "@mantine/core/styles/Menu.css";
import "@mantine/core/styles/ScrollArea.css";
import "@mantine/core/styles/Scroller.css";
import "@mantine/core/styles/Skeleton.css";
import "@mantine/core/styles/Spoiler.css";
import "@mantine/core/styles/ThemeIcon.css";
import "@mantine/core/styles/Tooltip.css";
import "@mantine/core/styles/VisuallyHidden.css";
import {
  MantineProvider,
  Portal,
  v8CssVariablesResolver,
  type MantineColorSchemeManager,
} from "@mantine/core";
import { useColorScheme } from "@mantine/hooks";
import { QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import ReactDOM from "react-dom/client";
import { browser } from "wxt/browser";
import {
  ANNOTATE_SELECTION_MESSAGE,
  type AnnotateSelectionResponse,
} from "../../lib/annotationFlow";
import {
  ANNOTATION_EXCLUDE_MATCHES,
  ANNOTATION_ORIGINS,
  ANNOTATIONS_TURNED_OFF_MESSAGE,
} from "../../lib/annotationAccess";
import { colorSchemeStore } from "../../lib/colorScheme";
import { useStoredValue } from "../../lib/hooks";
import { listAllAnnotationsForUrl } from "../../lib/annotations";
import {
  annotationVisibilityStore,
  blockedSitesStore,
  isBlockedSite,
  selectionToolbarStore,
} from "../../lib/annotationSettings";
import { queryKeys } from "../../lib/queries/queryKeys";
import {
  announceAnnotationChanges,
  listenForAnnotationChanges,
} from "../../lib/annotationChanges";
import { queryClient } from "../../lib/queryClient";
import {
  hasApiKey,
  initApiKey,
  routeThroughBackground,
  subscribeApiKey,
} from "../../lib/semble";
import { isSembleWebUrl } from "../../lib/sembleWeb";
import { theme } from "../../styles/theme";
import { AnnotationPopover } from "./components/AnnotationPopover";
import { PageAnnotations } from "./components/PageAnnotations";
import { getPageUrl, setPageUrl } from "./lib/pageUrl";
import { isEditableSelection } from "./lib/selection";
import { selectorFromSelection } from "./lib/textIndex";
import { annotate, close, getSession, open } from "./lib/session";

/**
 * The page half of the annotation flow, matching the web app's reader:
 * highlight a passage and an "Annotate" popover appears over it; saving
 * swaps it for a Saved bar (Add note, Undo, Share via Bluesky). Annotations
 * already on the page are drawn as strokes, each opening its card. The UI is
 * React + Mantine in a shadow root, so page styles don't touch it; the
 * background owns the API key and makes the calls.
 */

/** Keeps Mantine off the page's localStorage; the scheme is forced below. */
const fixedSchemeManager: MantineColorSchemeManager = {
  get: (defaultValue) => defaultValue,
  set: () => {},
  subscribe: () => {},
  unsubscribe: () => {},
  clear: () => {},
};

/** Keys that extend a selection when Shift is held. */
const SELECTION_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

function App(props: { host: HTMLElement; scale: number }) {
  const systemScheme = useColorScheme();
  const [preference] = useStoredValue(colorSchemeStore, "auto");
  const scheme = preference === "auto" ? systemScheme : preference;
  // Dropdowns that portal (menus, comboboxes, tooltips) land in the shadow
  // tree, where its styles reach them, not in the page's body
  const [portalTarget, setPortalTarget] = useState<HTMLDivElement | null>(
    null,
  );
  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider
        theme={{
          ...theme,
          scale: props.scale,
          components: {
            ...theme.components,
            Portal: Portal.extend({
              defaultProps: { target: portalTarget ?? undefined },
            }),
          },
        }}
        forceColorScheme={scheme}
        colorSchemeManager={fixedSchemeManager}
        cssVariablesSelector=":host"
        getRootElement={() => props.host}
        cssVariablesResolver={v8CssVariablesResolver}
      >
        {/* Mantine's dark-scheme selectors need the attribute inside the
            shadow tree too; the host only carries it for the variables */}
        <div
          data-mantine-color-scheme={scheme}
          ref={setPortalTarget}
          // `light-dark()` reads `color-scheme`, which Mantine sets on the
          // page's root, not in this shadow tree. Without it the note bubble
          // went light under white text in dark mode.
          style={{ colorScheme: scheme }}
        >
          <PageAnnotations host={props.host} />
          <AnnotationPopover />
        </div>
      </MantineProvider>
    </QueryClientProvider>
  );
}

export default defineContentScript({
  // Registered by the background once site access is granted (see
  // annotationAccess), so it isn't in the manifest or asked for at install
  registration: "runtime",
  matches: ANNOTATION_ORIGINS,
  // The web app's reader has its own annotator
  excludeMatches: ANNOTATION_EXCLUDE_MATCHES,
  cssInjectionMode: "ui",
  main(ctx) {
    if (isSembleWebUrl(location.href)) return;

    // The page's origin can't call the API; the background does, and keeps
    // the key. Read here only to know whether anyone is signed in.
    routeThroughBackground();
    const keyLoaded = initApiKey();

    let host: HTMLElement | undefined;
    let ui: { remove: () => void } | undefined;
    // Annotations turned off (site access given back): this copy stops for
    // good, as no new page gets one
    let isTurnedOff = false;
    let mounting: Promise<void> | undefined;
    let passageCount = 0;

    // Settings, kept current as they change in the popup or options page.
    // Until storage answers, nothing is offered.
    let showToolbar = false;
    let isBlocked = true;
    const applyBlockedSites = (sites: string[] | null) => {
      isBlocked = isBlockedSite(location.href, sites ?? []);
      // A note being written keeps its draft; it closes from its own buttons
      if (isBlocked && getSession()?.stage !== "note") close();
      if (!isBlocked) void showPageAnnotations();
    };
    const settingsLoaded = Promise.all([
      selectionToolbarStore()
        .getValue()
        .then((value) => (showToolbar = value)),
      blockedSitesStore().getValue().then(applyBlockedSites),
    ]);
    const unwatchToolbar = selectionToolbarStore().watch((value) => {
      showToolbar = value ?? true;
      if (!showToolbar && getSession()?.stage === "select") close();
    });
    const unwatchSites = blockedSitesStore().watch(applyBlockedSites);
    const unwatchVisibility = annotationVisibilityStore().watch(
      () => void showPageAnnotations(),
    );
    const unsubscribeKey = subscribeApiKey(() => {
      // Signed out or into another account: what was fetched was the old
      // account's, from its profile (which strokes are "yours") on down.
      // Reset, not clear: the hooks on screen refetch for the new one
      void queryClient.resetQueries();
      void showPageAnnotations();
    });
    ctx.onInvalidated(() => {
      unwatchToolbar();
      unwatchSites();
      unwatchVisibility();
      unsubscribeKey();
    });

    // Changes made in the popup, the side panel or another page, passed on
    // by the background
    ctx.onInvalidated(listenForAnnotationChanges(queryClient));

    // Changes made from a card on the page reach an open popup or side
    // panel, as the background's own saves do, and other pages through it
    ctx.onInvalidated(announceAnnotationChanges(queryClient));

    /** Mounts the UI on first use, so pages never annotated pay nothing. */
    function ensureUi(): Promise<void> {
      mounting ??= createShadowRootUi(ctx, {
        name: "semble-annotate",
        position: "inline",
        // A child of <html>, so its absolute box is the whole document
        anchor: "html",
        // After WXT's `all: initial` reset, which would unposition the host.
        // Its z-index puts the whole UI above the page in one stacking
        // context, so inside it, dropdowns stack over cards as usual.
        css: ":host { position: absolute !important; top: 0 !important; left: 0 !important; z-index: 2147483647 !important; }",
        // Keep typing in the note out of the page's keyboard shortcuts
        isolateEvents: ["keydown", "keyup", "keypress"],
        onMount(container, _shadow, shadowHost) {
          host = shadowHost;
          // Mantine sizes in rem: undo pages that change the root font size
          const rootSize = parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          );
          const root = ReactDOM.createRoot(container);
          root.render(
            <App host={shadowHost} scale={16 / (rootSize || 16)} />,
          );
          return root;
        },
        onRemove(root) {
          root?.unmount();
        },
      })
        .then((mounted) => {
          mounted.mount();
          ui = mounted;
        })
        .catch((error: unknown) => {
          // Forget the failure, so the next selection tries again
          mounting = undefined;
          throw error;
        });
      return mounting;
    }

    /**
     * Mounts the UI when the page has annotations to draw. Asked once per
     * page (and again on navigations and setting changes), from the cache
     * the strokes then read.
     */
    async function showPageAnnotations(): Promise<void> {
      await Promise.all([settingsLoaded, keyLoaded]);
      if (ctx.isInvalid || isTurnedOff || isBlocked || !hasApiKey() || host) {
        return;
      }
      const visibility = await annotationVisibilityStore().getValue();
      if (!visibility.mine && !visibility.others) return;
      const url = getPageUrl();
      try {
        const passages = await queryClient.fetchQuery({
          queryKey: queryKeys.annotations.allForUrl(url),
          queryFn: () => listAllAnnotationsForUrl(url),
        });
        if (passages.length > 0) await ensureUi();
      } catch {
        // Offline or signed out: the page just shows no strokes
      }
    }

    void showPageAnnotations();

    // Single-page apps navigate without reloading this script
    ctx.addEventListener(window, "wxt:locationchange", (event) => {
      setPageUrl(event.newUrl.href);
      // Blocking is by host, which a navigation can change
      void blockedSitesStore().getValue().then(applyBlockedSites);
    });

    const isInUi = (event: Event) =>
      !!host && event.composedPath().includes(host);

    /** The current selection as a passage, if it can be anchored. */
    function selectedPassage() {
      const selection = document.getSelection();
      const selector =
        selection && !selection.isCollapsed && !isEditableSelection(selection)
          ? selectorFromSelection(selection)
          : undefined;
      if (!selection || !selector) return undefined;
      const range = selection.getRangeAt(0).cloneRange();
      return { id: ++passageCount, selector, range };
    }

    /** Opens the popover for the current selection, if it can be anchored. */
    function handleSelection(): void {
      // After an extension reload this script is orphaned: its messages
      // would all fail, so it offers nothing (the fresh script takes over)
      if (ctx.isInvalid || isTurnedOff || isBlocked || !showToolbar) return;
      // Writing a note owns the passage until it closes
      if (getSession()?.stage === "note") return;

      const passage = selectedPassage();
      if (!passage) {
        // Only the Annotate prompt follows the selection; a saved bar stays
        // until it dismisses, so Undo and Add note aren't lost to a keystroke
        if (getSession()?.stage === "select") close();
        return;
      }

      ensureUi().then(
        () => open(passage),
        () => {
          // Mounting failed; ensureUi retries on the next selection
        },
      );
    }

    /**
     * The context menu's "Annotate selection": saves the selection as if its
     * Annotate button were clicked, so the Saved bar (Add note, Undo, Share)
     * follows.
     */
    async function annotateSelection(): Promise<AnnotateSelectionResponse> {
      // Read the selection before awaiting anything, while it's still there
      const passage = selectedPassage();
      await settingsLoaded;
      if (isBlocked) return { ok: false, reason: "blocked" };
      // An open note form keeps its draft; it's on screen, so nothing is lost
      if (getSession()?.stage === "note") return { ok: true };
      if (!passage) return { ok: false, reason: "unanchorable" };
      try {
        await ensureUi();
      } catch {
        return { ok: false, reason: "unanchorable" };
      }
      open(passage);
      annotate();
      return { ok: true };
    }

    // Listeners go through ctx, which removes them when the extension
    // reloads or updates under the page.

    // Selections finish on mouseup / shift+navigation keyup — evaluate then,
    // not on selectionchange, which also fires mid-drag.
    ctx.addEventListener(document, "mouseup", (event) => {
      if (!isInUi(event)) handleSelection();
    });
    ctx.addEventListener(document, "keyup", (event) => {
      if (event.shiftKey && SELECTION_KEYS.has(event.key)) handleSelection();
    });

    // A collapsed selection (clicked into empty space) drops the Annotate
    // prompt; after saving the selection is cleared on purpose, so it stays.
    ctx.addEventListener(document, "selectionchange", () => {
      if (
        getSession()?.stage === "select" &&
        document.getSelection()?.isCollapsed
      ) {
        close();
      }
    });

    // A press outside dismisses (a following mouseup re-opens for a fresh
    // selection); the note form only closes from its own buttons.
    ctx.addEventListener(
      document,
      "mousedown",
      (event) => {
        if (isInUi(event) || getSession()?.stage === "note") return;
        close();
      },
      { capture: true },
    );

    ctx.addEventListener(document, "keydown", (event) => {
      if (event.key === "Escape" && getSession()?.stage !== "note") close();
    });

    const onMessage = (message: unknown) => {
      // Turned off, no answer: the background saves the bare text instead,
      // as on pages without this script
      if (
        !ctx.isInvalid &&
        !isTurnedOff &&
        (message as { type?: unknown } | null)?.type ===
          ANNOTATE_SELECTION_MESSAGE
      ) {
        return annotateSelection();
      }
      if (
        (message as { type?: unknown } | null)?.type ===
        ANNOTATIONS_TURNED_OFF_MESSAGE
      ) {
        isTurnedOff = true;
        close();
        // Strokes, rail and cards all live in the UI, and leave with it
        ui?.remove();
        ui = undefined;
        host = undefined;
      }
    };
    browser.runtime.onMessage.addListener(onMessage);
    ctx.onInvalidated(() => browser.runtime.onMessage.removeListener(onMessage));

    // The popover tracks its passage through scrolling and layout changes
    // (see usePassageRect); an invalidated script just drops it.
    ctx.onInvalidated(close);
  },
});

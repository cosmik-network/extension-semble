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
import {
  MantineProvider,
  v8CssVariablesResolver,
  type MantineColorSchemeManager,
} from "@mantine/core";
import { useColorScheme } from "@mantine/hooks";
import ReactDOM from "react-dom/client";
import { browser } from "wxt/browser";
import {
  ANNOTATE_SELECTION_MESSAGE,
  type AnnotateSelectionResponse,
} from "../../lib/annotationFlow";
import {
  blockedSitesStore,
  isBlockedSite,
  selectionToolbarStore,
} from "../../lib/annotationSettings";
import { isSembleWebUrl } from "../../lib/sembleWeb";
import { theme } from "../../styles/theme";
import { AnnotationPopover } from "./components/AnnotationPopover";
import { isEditableSelection, selectorFromSelection } from "./lib/selection";
import { annotate, close, getSession, open } from "./lib/session";

/**
 * The page half of the annotation flow, matching the web app's reader:
 * highlight a passage and an "Annotate" popover appears over it; saving
 * swaps it for a Saved bar (Add note, Undo, Share via Bluesky). The UI is
 * React + Mantine in a shadow root, so page styles don't touch it; the
 * background owns the API key and makes the calls.
 */

/** Follows the OS scheme without touching the page's localStorage. */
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
  const scheme = useColorScheme();
  return (
    <MantineProvider
      theme={{ ...theme, scale: props.scale }}
      forceColorScheme={scheme}
      colorSchemeManager={fixedSchemeManager}
      cssVariablesSelector=":host"
      getRootElement={() => props.host}
      cssVariablesResolver={v8CssVariablesResolver}
    >
      {/* Mantine's dark-scheme selectors need the attribute inside the
          shadow tree too; the host only carries it for the variables */}
      <div data-mantine-color-scheme={scheme}>
        <AnnotationPopover />
      </div>
    </MantineProvider>
  );
}

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  // The web app's reader has its own annotator
  excludeMatches: [
    "https://semble.so/*",
    "https://www.semble.so/*",
    "https://dev.semble.so/*",
  ],
  cssInjectionMode: "ui",
  main(ctx) {
    if (isSembleWebUrl(location.href)) return;

    let host: HTMLElement | undefined;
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
    ctx.onInvalidated(() => {
      unwatchToolbar();
      unwatchSites();
    });

    /** Mounts the UI on first use, so pages never annotated pay nothing. */
    function ensureUi(): Promise<void> {
      mounting ??= createShadowRootUi(ctx, {
        name: "semble-annotate",
        position: "inline",
        // A child of <html>, so its absolute box is the whole document
        anchor: "html",
        // After WXT's `all: initial` reset, which would unposition the host
        css: ":host { position: absolute !important; top: 0 !important; left: 0 !important; }",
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
        .then((ui) => ui.mount())
        .catch((error: unknown) => {
          // Forget the failure, so the next selection tries again
          mounting = undefined;
          throw error;
        });
      return mounting;
    }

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
      if (ctx.isInvalid || isBlocked || !showToolbar) return;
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
      if (
        !ctx.isInvalid &&
        (message as { type?: unknown } | null)?.type ===
          ANNOTATE_SELECTION_MESSAGE
      ) {
        return annotateSelection();
      }
    };
    browser.runtime.onMessage.addListener(onMessage);
    ctx.onInvalidated(() => browser.runtime.onMessage.removeListener(onMessage));

    // The popover tracks its passage through scrolling and layout changes
    // (see usePassageRect); an invalidated script just drops it.
    ctx.onInvalidated(close);
  },
});

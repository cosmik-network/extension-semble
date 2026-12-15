import { Popover } from "@mantine/core";
import { browser } from "wxt/browser";
import {
  OPEN_PASSAGE_MESSAGE,
  SHOW_PASSAGE_MESSAGE,
  type OpenPassageMessage,
  type ShowPassageMessage,
} from "../../../../lib/annotationFlow";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  annotationVisibilityStore,
  blockedSitesStore,
  DEFAULT_ANNOTATION_VISIBILITY,
  isBlockedSite,
} from "../../../../lib/annotationSettings";
import { useHasApiKey, useStoredValue } from "../../../../lib/hooks";
import { useMyProfile, usePageAnnotations } from "../../../../lib/queries";
import { usePageStrokes, type Stroke } from "../../hooks/usePageStrokes";
import { clearHighlights, paintHighlights } from "../../lib/highlights";
import { getPageUrl, subscribePageUrl } from "../../lib/pageUrl";
import { getSession, subscribe as subscribeSession } from "../../lib/session";
import { textRects } from "../../lib/textIndex";
import { AnnotationRail } from "../AnnotationRail";
import { PassageCard } from "../PassageCard";
import classes from "./PageAnnotations.module.css";

/**
 * Within the UI's own stacking context (the host is above the page): under
 * the dropdowns the card opens, which Mantine stacks at 300.
 */
const Z_INDEX = 200;

/** Hovering a stroke this long opens its card, like links in the reader. */
const OPEN_DELAY_MS = 300;
/** Grace for the pointer to cross from the stroke to its card. */
const CLOSE_DELAY_MS = 250;
/** No scroll began this soon after the jump: the passage is already in place. */
const SCROLL_START_MS = 150;
/** No scroll event for this long: the scroll has ended. */
const SCROLL_SETTLE_MS = 120;
/** Flash anyway after this long, whatever the scroll is doing. */
const MAX_SCROLL_WAIT_MS = 2000;
/** How long a stroke jumped to from the rail stays lit. */
const FLASH_MS = 1200;

/**
 * Runs `done` once scrolling has stopped: when no scroll event has come for a
 * moment, or at once if nothing starts moving. Gives up waiting after
 * `MAX_SCROLL_WAIT_MS`. Returns a cancel function.
 */
function afterScroll(done: () => void): () => void {
  let settle = window.setTimeout(finish, SCROLL_START_MS);
  const cap = window.setTimeout(finish, MAX_SCROLL_WAIT_MS);
  const onScroll = () => {
    clearTimeout(settle);
    settle = window.setTimeout(finish, SCROLL_SETTLE_MS);
  };
  // Any scroller counts: the page, or a pane inside it
  document.addEventListener("scroll", onScroll, {
    capture: true,
    passive: true,
  });

  function cancel() {
    clearTimeout(settle);
    clearTimeout(cap);
    document.removeEventListener("scroll", onScroll, { capture: true });
  }
  function finish() {
    cancel();
    done();
  }
  return cancel;
}

/** Where a stroke was hit: its id, and which of its lines. */
interface Hit {
  id: string;
  line: number;
}

/** A mousemove, read while it dispatches, for handling a frame later. */
interface PointerMove {
  x: number;
  y: number;
  buttons: number;
  /** Over the card, the rail or the selection popover */
  isInUi: boolean;
  isOnLink: boolean;
}

interface OpenCard extends Hit {
  /** Clicked into, or opened on purpose: stays until a click outside. */
  isEngaged: boolean;
}

/** A stroke's line boxes in document coordinates. */
function documentRects(stroke: Stroke) {
  return textRects(stroke.range).map((rect) => ({
    top: rect.top + window.scrollY,
    left: rect.left + window.scrollX,
    width: rect.width,
    height: rect.height,
  }));
}

function hitTest(strokes: Stroke[], x: number, y: number): Hit | null {
  for (const stroke of strokes) {
    const box = stroke.range.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) {
      continue;
    }
    const line = textRects(stroke.range).findIndex(
      (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom,
    );
    if (line >= 0) return { id: stroke.group.id, line };
  }
  return null;
}

/** A link inside a stroke keeps its own click. */
const isOnLink = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a");

/**
 * Everyone's annotations on the page, as in the web app's reader: a low
 * marker stroke on each passage (yellow where you're one of the annotators,
 * blue where only others are), overlaps merged into one stroke, and a rail
 * marking where they are. Hovering a stroke opens its card after
 * {@link OPEN_DELAY_MS}; clicking one opens it at once and keeps it open.
 */
export function PageAnnotations(props: { host: HTMLElement }) {
  const url = useSyncExternalStore(subscribePageUrl, getPageUrl);
  const hasKey = useHasApiKey();
  const [blockedSites] = useStoredValue(blockedSitesStore, []);
  const [visibility] = useStoredValue(
    annotationVisibilityStore,
    DEFAULT_ANNOTATION_VISIBILITY,
  );
  const isEnabled =
    hasKey &&
    !isBlockedSite(url, blockedSites) &&
    (visibility.mine || visibility.others);

  const myId = useMyProfile().data?.id;
  const all = usePageAnnotations(url, { enabled: isEnabled });
  const mine = usePageAnnotations(url, {
    authorId: myId,
    enabled: isEnabled && !!myId,
  });
  const myCards = useMemo(
    () =>
      new Map(
        (mine.data ?? []).flatMap((passage) =>
          passage.cards[0] ? [[passage.cid, passage.cards[0].cardId]] : [],
        ),
      ),
    [mine.data],
  );
  const strokes = usePageStrokes({
    passages: isEnabled ? all.data : undefined,
    myCards,
    visibility,
  });

  // The selection popover (Annotate, Saved, the note form) owns the page
  // while it's up
  const session = useSyncExternalStore(subscribeSession, getSession);
  const hasSession = !!session;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [card, setCard] = useState<OpenCard | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);

  const cardStroke = card
    ? strokes.find((stroke) => stroke.group.id === card.id)
    : undefined;

  // A stroke that's gone (removed, or no longer on the page) takes its card
  const isCardGone = !!card && !cardStroke;
  useEffect(() => {
    if (isCardGone) setCard(null);
  }, [isCardGone]);

  useEffect(() => {
    if (!hasSession) return;
    setCard(null);
    setHoveredId(null);
  }, [hasSession]);

  // The hovered stroke is often the open one too
  const activeIds = [...new Set([hoveredId, card?.id, flashId])].filter(
    (id): id is string => !!id,
  );
  const activeKey = activeIds.join("|");

  useEffect(() => {
    paintHighlights(
      strokes.map((stroke) => ({
        id: stroke.group.id,
        isMine: stroke.group.isMine,
        range: stroke.range,
      })),
      activeKey ? activeKey.split("|") : [],
    );
  }, [strokes, activeKey]);

  useEffect(() => clearHighlights, []);

  // -- Hover and click ------------------------------------------------------

  const openTimer = useRef<{ id: string; timeout: number } | null>(null);
  const closeTimer = useRef<number | null>(null);

  const cancelOpen = () => {
    if (openTimer.current) clearTimeout(openTimer.current.timeout);
    openTimer.current = null;
  };
  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const isInUi = (event: Event) => event.composedPath().includes(props.host);

  const onHover = useEffectEvent((hit: Hit | null) => {
    setHoveredId(hit?.id ?? null);
    if (!hit) {
      cancelOpen();
      if (card && !card.isEngaged && closeTimer.current === null) {
        closeTimer.current = window.setTimeout(() => {
          closeTimer.current = null;
          setCard((current) => (current?.isEngaged ? current : null));
        }, CLOSE_DELAY_MS);
      }
      return;
    }
    if (card?.id === hit.id) {
      cancelClose();
      return;
    }
    // An engaged card stays put until a click elsewhere
    if (card?.isEngaged || openTimer.current?.id === hit.id) return;
    cancelOpen();
    openTimer.current = {
      id: hit.id,
      timeout: window.setTimeout(() => {
        openTimer.current = null;
        cancelClose();
        setCard({ ...hit, isEngaged: false });
      }, OPEN_DELAY_MS),
    };
  });

  const onMouseMove = useEffectEvent((move: PointerMove) => {
    // Not while selecting text, or while the selection popover is up
    if (move.buttons || getSession()) return;
    if (move.isInUi) {
      // On the card (or the rail): keep what's open
      cancelOpen();
      cancelClose();
      return;
    }
    onHover(move.isOnLink ? null : hitTest(strokes, move.x, move.y));
  });

  const onMouseDown = useEffectEvent((event: MouseEvent) => {
    if (isInUi(event)) return;
    cancelOpen();
    cancelClose();
    setCard(null);
    setHoveredId(null);
  });

  const onClick = useEffectEvent((event: MouseEvent) => {
    if (isInUi(event) || isOnLink(event.target) || getSession()) return;
    if (document.getSelection()?.isCollapsed === false) return;
    const hit = hitTest(strokes, event.clientX, event.clientY);
    if (!hit) return;
    cancelOpen();
    cancelClose();
    setCard(null);
    // The side panel shows the passage's notes, saves and connections
    const cid = strokes.find((stroke) => stroke.group.id === hit.id)?.group
      .passages[0]?.passage.cid;
    if (cid) {
      const message: OpenPassageMessage = { type: OPEN_PASSAGE_MESSAGE, cid };
      void browser.runtime.sendMessage(message).catch(() => {});
    }
  });

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") setCard(null);
  });

  const hasStrokes = strokes.length > 0;
  useEffect(() => {
    if (!hasStrokes) return;
    let frame = 0;
    let last: PointerMove | undefined;
    const move = (event: MouseEvent) => {
      // Read now: once dispatch ends, composedPath() comes back empty
      last = {
        x: event.clientX,
        y: event.clientY,
        buttons: event.buttons,
        isInUi: isInUi(event),
        isOnLink: isOnLink(event.target),
      };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (last) onMouseMove(last);
      });
    };
    const options = { capture: true, passive: true };
    document.addEventListener("mousemove", move, options);
    document.addEventListener("mousedown", onMouseDown, { capture: true });
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousemove", move, options);
      document.removeEventListener("mousedown", onMouseDown, { capture: true });
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
      cancelOpen();
      cancelClose();
    };
  }, [hasStrokes]);

  // A hovered stroke reads as clickable
  useEffect(() => {
    if (!hoveredId) return;
    const root = document.documentElement;
    const previous = root.style.cursor;
    root.style.cursor = "pointer";
    return () => {
      root.style.cursor = previous;
    };
  }, [hoveredId]);

  // -- The rail -------------------------------------------------------------

  const flashTimer = useRef<number | undefined>(undefined);
  const cancelScrollWait = useRef<(() => void) | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(flashTimer.current);
      cancelScrollWait.current?.();
    },
    [],
  );

  const jumpTo = (id: string, openCard = true) => {
    const stroke = strokes.find((s) => s.group.id === id);
    const start = stroke?.range.startContainer;
    const element =
      start?.nodeType === Node.ELEMENT_NODE
        ? (start as Element)
        : start?.parentElement;
    if (!stroke || !element) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // scrollIntoView finds whichever container scrolls, page or inner pane
    element.scrollIntoView({
      block: "center",
      behavior: reduceMotion ? "auto" : "smooth",
    });
    cancelOpen();
    cancelClose();
    if (openCard) setCard({ id, line: 0, isEngaged: true });
    // Flash once the scroll lands. A smooth scroll down a long article takes
    // longer than the flash, which would end before the reader got there.
    clearTimeout(flashTimer.current);
    cancelScrollWait.current?.();
    setFlashId(null);
    cancelScrollWait.current = afterScroll(() => {
      setFlashId(id);
      flashTimer.current = window.setTimeout(() => setFlashId(null), FLASH_MS);
    });
  };

  // The side panel's card was clicked: scroll to the passage and flash it,
  // without opening the card over the text the reader came to see
  const onShowPassage = useEffectEvent((cid: string) => {
    const stroke = strokes.find((s) =>
      s.group.passages.some((item) => item.passage.cid === cid),
    );
    if (stroke) jumpTo(stroke.group.id, false);
  });
  useEffect(() => {
    const listener = (message: unknown) => {
      const { type, cid } = (message ?? {}) as Partial<ShowPassageMessage>;
      if (type === SHOW_PASSAGE_MESSAGE && cid) onShowPassage(cid);
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, []);

  if (!hasStrokes) return null;

  const cardRect = cardStroke
    ? (() => {
        const rects = documentRects(cardStroke);
        return rects[card?.line ?? 0] ?? rects[0];
      })()
    : undefined;

  return (
    <>
      {activeIds.map((id) => {
        const stroke = strokes.find((s) => s.group.id === id);
        if (!stroke || stroke.group.count < 2) return null;
        const last = documentRects(stroke).at(-1);
        if (!last) return null;
        return (
          <span
            key={id}
            aria-hidden
            className={`${classes.chip} ${stroke.group.isMine ? classes.mine : classes.others}`}
            style={{ top: last.top - 8, left: last.left + last.width - 4 }}
          >
            {stroke.group.count}
          </span>
        );
      })}

      {card && cardStroke && cardRect && (
        <Popover
          key={card.id}
          opened
          onClose={() => setCard(null)}
          position="bottom-start"
          withinPortal={false}
          zIndex={Z_INDEX}
          // Outside presses are handled by the page listener above, which
          // sees through the shadow root
          closeOnClickOutside={false}
          returnFocus={false}
          // After flip and shift: the room left on that side, for the card
          // to cap its height at (a save form outgrows a low anchor)
          middlewares={{
            flip: true,
            shift: true,
            size: {
              padding: 8,
              apply: ({ availableHeight, elements }) =>
                elements.floating.style.setProperty(
                  "--passage-card-room",
                  `${Math.max(availableHeight, 240)}px`,
                ),
            },
          }}
          radius="lg"
          shadow="md"
        >
          <Popover.Target>
            <span
              style={{
                position: "absolute",
                pointerEvents: "none",
                ...cardRect,
              }}
            />
          </Popover.Target>
          <Popover.Dropdown
            p={0}
            onPointerDownCapture={() =>
              setCard((current) => current && { ...current, isEngaged: true })
            }
          >
            <PassageCard
              // Another stroke starts over, out of any save or connect
              key={cardStroke.group.id}
              group={cardStroke.group}
              onClose={() => setCard(null)}
            />
          </Popover.Dropdown>
        </Popover>
      )}

      <AnnotationRail strokes={strokes} onSelect={jumpTo} />
    </>
  );
}

import { Popover } from "@mantine/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { documentRect } from "../../lib/selection";
import {
  annotate,
  close,
  getSession,
  isPageSaved,
  saveNote,
  savePage,
  setStage,
  subscribe,
  undo,
  type Passage,
} from "../../lib/session";
import { AnnotationNoteForm } from "../AnnotationNoteForm";
import { AnnotationSavedBar } from "../AnnotationSavedBar";
import { SelectionToolbar } from "../SelectionToolbar";

/** Above anything the page stacks. */
const Z_INDEX = 2147483647;

/**
 * The passage's box, in document coordinates, re-measured whenever it could
 * have moved: window resizes, layout shifts (lazy images, expanding
 * sections) and inner scrollers, which the page-level scroll doesn't cover.
 */
function usePassageRect(passage: Passage) {
  const [rect, setRect] = useState(() => documentRect(passage.range));

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRect(documentRect(passage.range)));
    };
    window.addEventListener("resize", update);
    document.addEventListener("scroll", update, { capture: true, passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(document.documentElement);
    if (document.body) observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, { capture: true });
      observer.disconnect();
    };
  }, [passage.range]);

  return rect;
}

function PassagePopover(props: { passage: Passage }) {
  const session = useSyncExternalStore(subscribe, getSession);
  const rect = usePassageRect(props.passage);
  if (!session || !rect) return null;
  const stage = session.stage;

  return (
    <Popover
      opened
      position={stage === "note" ? "bottom" : "top"}
      withinPortal={false}
      zIndex={Z_INDEX}
      // Outside presses and Escape are handled by the page listeners, which
      // see through the shadow root
      closeOnClickOutside={false}
      closeOnEscape={false}
      trapFocus={stage === "note"}
      returnFocus={false}
      radius="lg"
      shadow="md"
    >
      <Popover.Target>
        <span
          style={{ position: "absolute", pointerEvents: "none", ...rect }}
        />
      </Popover.Target>
      <Popover.Dropdown
        p={stage === "note" ? "sm" : 4}
        onKeyDown={(e) => {
          if (e.key === "Escape" && stage !== "note") close();
        }}
      >
        {stage === "select" && <SelectionToolbar onAnnotate={annotate} />}
        {stage === "saved" && (
          <AnnotationSavedBar
            quote={props.passage.selector.exact}
            cid={session.savedCid}
            isSaved={!!session.savedCardId}
            hasFailed={session.hasFailed}
            reconnectNeeded={session.scopeMissing}
            isUndoing={session.isUndoing}
            onAddNote={() => setStage("note")}
            onUndo={undo}
            onDismiss={close}
          />
        )}
        {stage === "note" && session.savedCardId && (
          <AnnotationNoteForm
            onSave={saveNote}
            isPageSaved={isPageSaved}
            onSavePage={savePage}
            onClose={close}
          />
        )}
      </Popover.Dropdown>
    </Popover>
  );
}

/** The selection popover: Annotate, then the saved bar, then the note form. */
export function AnnotationPopover() {
  const session = useSyncExternalStore(subscribe, getSession);
  if (!session) return null;
  // Keyed by passage, so each selection starts with fresh popover state
  return (
    <PassagePopover key={session.passage.id} passage={session.passage} />
  );
}

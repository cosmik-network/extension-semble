import { useState } from "react";
import type { SimilarUrl } from "../../../../lib/library";
import { BottomDrawer } from "../BottomDrawer";
import { ConnectionComposer } from "../ConnectionComposer";
import { SaveUrlDrawer, type SaveUrlTarget } from "../SaveUrlDrawer";

/** What a page card's buttons do. */
export interface CardActions {
  /** Opens the form to save the page, or edit it once saved. */
  save: (page: SimilarUrl) => void;
  /** Opens the form to connect the page to another. */
  connect: (page: SimilarUrl) => void;
}

/**
 * One save drawer and one connect drawer for a whole list of page cards: pass
 * `actions` to the cards, and render `drawers` beside the list. With
 * `currentUrl`, connecting starts from that page to the card's; without, it
 * starts from the card's and asks for the other end.
 */
export function useCardDrawers(currentUrl?: string) {
  const [saving, setSaving] = useState<SaveUrlTarget | null>(null);
  const [connecting, setConnecting] = useState<SimilarUrl | null>(null);
  // Apart from the pages, which stay put while their drawer slides away
  const [opened, setOpened] = useState<"save" | "connect" | null>(null);
  const close = () => setOpened(null);

  const actions: CardActions = {
    save: (page) => {
      setSaving({
        url: page.metadata.url,
        title: page.metadata.title,
        inLibrary: page.inLibrary,
      });
      setOpened("save");
    },
    connect: (page) => {
      setConnecting(page);
      setOpened("connect");
    },
  };

  return {
    actions,
    drawers: (
      <>
        <SaveUrlDrawer
          target={saving}
          opened={opened === "save"}
          onClose={close}
        />
        <BottomDrawer
          title="Add connection"
          size="90%"
          opened={opened === "connect"}
          onClose={close}
        >
          {connecting &&
            (currentUrl ? (
              <ConnectionComposer
                url={currentUrl}
                initialTarget={connecting.metadata}
                onClose={close}
                onCreated={close}
              />
            ) : (
              <ConnectionComposer
                url={connecting.metadata.url}
                metadata={connecting.metadata}
                onClose={close}
                onCreated={close}
              />
            ))}
        </BottomDrawer>
      </>
    ),
  };
}

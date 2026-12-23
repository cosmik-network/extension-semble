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
  // `from` is kept too: the side panel can move to another page meanwhile
  const [connecting, setConnecting] = useState<{
    page: SimilarUrl;
    from?: string;
  } | null>(null);
  // Apart from the pages, which stay put while their drawer slides away
  const [opened, setOpened] = useState<{ kind: "save" | "connect" } | null>(
    null,
  );
  // Only the opening it was made for: a form dismissed while saving calls it
  // later, when another drawer may be open
  const close = () =>
    setOpened((current) => (current === opened ? null : current));

  const actions: CardActions = {
    save: (page) => {
      setSaving({
        url: page.metadata.url,
        title: page.metadata.title,
        inLibrary: page.inLibrary,
      });
      setOpened({ kind: "save" });
    },
    connect: (page) => {
      setConnecting({ page, from: currentUrl });
      setOpened({ kind: "connect" });
    },
  };

  return {
    actions,
    drawers: (
      <>
        <SaveUrlDrawer
          target={saving}
          opened={opened?.kind === "save"}
          onClose={close}
        />
        <BottomDrawer
          title="Add connection"
          size="90%"
          opened={opened?.kind === "connect"}
          onClose={close}
        >
          {connecting &&
            (connecting.from ? (
              <ConnectionComposer
                key={connecting.page.metadata.url}
                url={connecting.from}
                initialTarget={connecting.page.metadata}
                onClose={close}
                onCreated={close}
              />
            ) : (
              <ConnectionComposer
                key={connecting.page.metadata.url}
                url={connecting.page.metadata.url}
                metadata={connecting.page.metadata}
                onClose={close}
                onCreated={close}
              />
            ))}
        </BottomDrawer>
      </>
    ),
  };
}

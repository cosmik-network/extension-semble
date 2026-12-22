import { useState } from "react";
import type { SimilarUrl } from "../../../../lib/library";
import { SaveUrlDrawer, type SaveUrlTarget } from "./SaveUrlDrawer";

/** One save drawer for a whole list: `open` it from a row, render `drawer`. */
export function useSaveDrawer() {
  const [target, setTarget] = useState<SaveUrlTarget | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  return {
    open: (page: SimilarUrl) => {
      setTarget({
        url: page.metadata.url,
        title: page.metadata.title,
        inLibrary: page.inLibrary,
      });
      setIsOpen(true);
    },
    drawer: (
      <SaveUrlDrawer
        target={target}
        opened={isOpen}
        onClose={() => setIsOpen(false)}
      />
    ),
  };
}

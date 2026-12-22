import { createContext, useContext, useEffect } from "react";

/** Set by BottomDrawer, for the form inside it to say it's saving. */
export const DrawerBusyContext = createContext<
  ((busy: boolean) => void) | undefined
>(undefined);

/**
 * Keeps the surrounding drawer open while `busy`: closing it would unmount the
 * form, and with it the error if the save fails. Does nothing outside one.
 */
export function useDrawerBusy(busy: boolean) {
  const setBusy = useContext(DrawerBusyContext);
  useEffect(() => {
    if (!busy || !setBusy) return;
    setBusy(true);
    return () => setBusy(false);
  }, [busy, setBusy]);
}

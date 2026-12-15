import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { browser } from "wxt/browser";
import { getActiveTabUrl } from "../../../lib/activeTab";
import { followTabsStore } from "../../../lib/followTabs";
import { useStoredValue } from "../../../lib/hooks";

const QUERY_KEY = ["activeTabUrl"];

/**
 * URL of the active tab (`null` when there is none). Browser state rather
 * than a Semble endpoint, so it lives here instead of `lib/queries`.
 *
 * The popup closes when the tab changes, so it reads the URL once. The side
 * panel stays open. It watches the tabs and, in `auto` mode, shows each new
 * page. In `manual` mode it keeps the shown page and reports the newer one
 * as `pendingUrl`. The caller calls `refresh` to switch to it.
 */
export function useActiveTabUrl(surface: "popup" | "sidepanel" = "popup") {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => (await getActiveTabUrl()) ?? null,
    staleTime: Infinity,
  });
  const [mode] = useStoredValue(followTabsStore, "auto");
  // `undefined` until the first tab event
  const [latest, setLatest] = useState<string | null | undefined>(undefined);
  const watching = surface === "sidepanel";

  useEffect(() => {
    if (!watching) return;
    let active = true;
    const read = () => {
      void getActiveTabUrl().then((url) => {
        if (active) setLatest(url ?? null);
      });
    };
    const onUpdated = (
      _tabId: number,
      changeInfo: { url?: string },
      tab: { active?: boolean },
    ) => {
      if (changeInfo.url && tab.active) read();
    };
    browser.tabs.onActivated.addListener(read);
    browser.tabs.onUpdated.addListener(onUpdated);
    browser.windows?.onFocusChanged.addListener(read);
    return () => {
      active = false;
      browser.tabs.onActivated.removeListener(read);
      browser.tabs.onUpdated.removeListener(onUpdated);
      browser.windows?.onFocusChanged.removeListener(read);
    };
  }, [watching]);

  const refresh = () => {
    if (latest !== undefined) queryClient.setQueryData(QUERY_KEY, latest);
  };

  // Auto mode follows every change. Switching from manual catches up too.
  useEffect(() => {
    if (watching && mode === "auto" && latest !== undefined) {
      queryClient.setQueryData(QUERY_KEY, latest);
    }
  }, [watching, mode, latest, queryClient]);

  const pendingUrl =
    watching &&
    mode === "manual" &&
    latest !== undefined &&
    query.data !== undefined &&
    latest !== query.data
      ? latest
      : undefined;

  return { ...query, pendingUrl, refresh };
}

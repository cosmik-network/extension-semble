import { useState } from "react";
import { Tabs } from "@mantine/core";
import { FollowingTab } from "./FollowingTab";
import { NotificationsTab } from "./NotificationsTab";

const PANEL_STYLE = {
  flex: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
} as const;

/** What's happening on Semble, beyond the current page. */
export function ActivityView() {
  const [tab, setTab] = useState<string>("notifications");

  return (
    <Tabs
      value={tab}
      onChange={(value) => setTab(value ?? "notifications")}
      style={PANEL_STYLE}
    >
      <Tabs.List grow>
        <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
        <Tabs.Tab value="following">Following</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="notifications" pt="sm" style={PANEL_STYLE}>
        <NotificationsTab active={tab === "notifications"} />
      </Tabs.Panel>
      <Tabs.Panel value="following" pt="sm" style={PANEL_STYLE}>
        <FollowingTab active={tab === "following"} />
      </Tabs.Panel>
    </Tabs>
  );
}

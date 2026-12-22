import { FiUsers } from "react-icons/fi";
import { browser } from "wxt/browser";
import { useFollowingFeed, useMyProfile } from "../../../../lib/queries";
import { SEMBLE_PEOPLE_URL } from "../../../../lib/sembleWeb";
import { ActivityRow, ActivityRowSkeleton } from "../ActivityRow";
import { ErrorBoundary } from "../ErrorBoundary";
import { InfiniteList } from "../InfiniteList";
import { useSaveDrawer } from "../SaveUrlDrawer";

/** What the people and collections you follow have saved and connected. */
export function FollowingTab(props: { active: boolean }) {
  const query = useFollowingFeed({ enabled: props.active });
  const myId = useMyProfile().data?.id;
  const saveDrawer = useSaveDrawer();

  return (
    <>
      <InfiniteList
        query={query}
        getItems={(page) => page.activities}
        getKey={(item) => item.id}
        renderItem={(item) => (
          // One malformed item drops its own row, not the whole popup
          <ErrorBoundary fallback={null}>
            <ActivityRow
              activity={item}
              myId={myId}
              onSavePage={saveDrawer.open}
            />
          </ErrorBoundary>
        )}
        renderSkeleton={() => <ActivityRowSkeleton />}
        skeletonCount={4}
        empty={{
          icon: FiUsers,
          message: "Nothing here yet",
          description:
            "Follow people on Semble to see what they save and connect.",
          action: {
            label: "Find people to follow",
            onClick: () => void browser.tabs.create({ url: SEMBLE_PEOPLE_URL }),
          },
        }}
      />
      {saveDrawer.drawer}
    </>
  );
}

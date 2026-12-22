import { LuLibrary } from "react-icons/lu";
import { useMyProfile, useUrlSavers } from "../../../../lib/queries";
import { BottomDrawer } from "../BottomDrawer";
import { InfiniteList } from "../InfiniteList";
import { SaverItem } from "./SaverItem";
import { SaverItemSkeleton } from "./Skeleton.SaverItem";

/**
 * Bottom sheet listing everyone who saved the URL. Savers are only fetched
 * once the drawer opens.
 */
export function SaversDrawer(props: {
  url: string;
  opened: boolean;
  onClose: () => void;
}) {
  const query = useUrlSavers(props.url, { enabled: props.opened });
  const myId = useMyProfile().data?.id;

  return (
    <BottomDrawer
      title="Saved by"
      opened={props.opened}
      onClose={props.onClose}
    >
      <InfiniteList
        query={query}
        getItems={(page) => page.savers}
        getKey={(saver) => saver.id}
        renderItem={(saver) => (
          <SaverItem
            saver={saver}
            canFollow={!!myId && saver.id !== myId}
          />
        )}
        empty={{
          icon: LuLibrary,
          message: "No one has saved this page yet",
          description: "Add it to your library to be the first.",
        }}
        renderSkeleton={() => <SaverItemSkeleton />}
      />
    </BottomDrawer>
  );
}

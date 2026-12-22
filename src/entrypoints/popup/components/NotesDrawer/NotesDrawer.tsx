import { MdOutlineStickyNote2 } from "react-icons/md";
import { useMyProfile, useUrlNotes } from "../../../../lib/queries";
import { BottomDrawer } from "../BottomDrawer";
import { InfiniteList } from "../InfiniteList";
import { NoteItem } from "./NoteItem";
import { NoteItemSkeleton } from "./Skeleton.NoteItem";

/**
 * Bottom sheet listing everyone's notes on the URL. Notes are only fetched
 * once the drawer opens.
 */
export function NotesDrawer(props: {
  url: string;
  opened: boolean;
  onClose: () => void;
}) {
  const query = useUrlNotes(props.url, { enabled: props.opened });
  const myId = useMyProfile().data?.id;

  return (
    <BottomDrawer
      title="Notes on this page"
      opened={props.opened}
      onClose={props.onClose}
    >
      <InfiniteList
        query={query}
        getItems={(page) => page.notes}
        getKey={(note) => note.id}
        renderItem={(note) => (
          <NoteItem note={note} isMine={note.author.id === myId} />
        )}
        empty={{
          icon: MdOutlineStickyNote2,
          message: "No notes on this page yet",
          description: "Save the page with a note to add the first one.",
        }}
        renderSkeleton={() => <NoteItemSkeleton />}
        skeletonCount={4}
      />
    </BottomDrawer>
  );
}

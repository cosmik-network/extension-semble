import {
  ActionIcon,
  Anchor,
  Avatar,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { useState, type ReactNode } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import { MdOutlineStickyNote2 } from "react-icons/md";
import {
  passageQuote,
  type AnnotationPassage,
  type AnnotationSaver,
} from "../../../../lib/annotations";
import { describeError } from "../../../../lib/errors";
import { useRemoveFromLibrary } from "../../../../lib/mutations";
import {
  useAnnotationLibraryStatus,
  useAnnotationSavers,
} from "../../../../lib/queries";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { getRelativeTime } from "../../../../lib/time";
import { Clamped } from "../AnnotationCard";
import { PassageNoteForm } from "../PassageForms";

interface RowProps {
  entry: AnnotationSaver;
  isMine?: boolean;
  end?: ReactNode;
  hideNote?: boolean;
  children?: ReactNode;
}

function AnnotatorRow(props: RowProps) {
  const { user, note, savedAt } = props.entry;

  return (
    <Paper bg="var(--mantine-color-gray-light)" radius="lg" py={10} px={12}>
      <Group gap={8} wrap="nowrap" align="flex-start">
        <Avatar
          src={user.avatarUrl?.replace("avatar", "avatar_thumbnail")}
          name={user.name || user.handle}
          alt=""
          size={28}
        />
        <Stack gap={4} flex={1} miw={0}>
          <Group gap="xs" wrap="nowrap" justify="space-between" mih={28}>
            <Text fz="sm" c="dimmed" lineClamp={1} miw={0}>
              {props.isMine ? (
                <Text span inherit fw={600} c="bright">
                  You
                </Text>
              ) : (
                <Anchor
                  href={sembleProfileUrl(user.handle)}
                  target="_blank"
                  rel="noreferrer"
                  inherit
                  fw={600}
                  c="bright"
                >
                  {user.name || `@${user.handle}`}
                </Anchor>
              )}
              {" · "}
              {getRelativeTime(savedAt)}
            </Text>
            {props.end}
          </Group>
          {note && !props.hideNote && (
            <Clamped>
              <Text fz="sm" c="bright" style={{ whiteSpace: "pre-wrap" }}>
                {note}
              </Text>
            </Clamped>
          )}
          {props.children}
        </Stack>
      </Group>
    </Paper>
  );
}

function MyAnnotation(props: {
  entry: AnnotationSaver;
  passage: AnnotationPassage;
}) {
  const [mode, setMode] = useState<"edit" | "remove" | null>(null);
  const removeAnnotation = useRemoveFromLibrary();
  const { cardId, note } = props.entry;
  const noteLabel = note ? "Edit note" : "Add a note";

  return (
    <AnnotatorRow
      entry={props.entry}
      isMine
      hideNote={mode === "edit"}
      end={
        mode !== "remove" && (
          <Group gap={4} wrap="nowrap" flex="none">
            <Tooltip label={noteLabel} position="top-end" withArrow>
              <ActionIcon
                variant={mode === "edit" ? "light" : "subtle"}
                color="gray"
                radius="xl"
                aria-label={noteLabel}
                aria-expanded={mode === "edit"}
                onClick={() => setMode(mode === "edit" ? null : "edit")}
              >
                {note ? (
                  <LuPencil size={16} />
                ) : (
                  <MdOutlineStickyNote2 size={16} />
                )}
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Remove annotation" position="top-end" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                radius="xl"
                aria-label="Remove annotation"
                onClick={() => {
                  removeAnnotation.reset();
                  setMode("remove");
                }}
              >
                <LuTrash2 size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        )
      }
    >
      {mode === "remove" && (
        <Stack gap="xs">
          <Stack gap={0}>
            <Text fz="sm" fw={500} c="red">
              Remove annotation?
            </Text>
            {note && (
              <Text fz="xs" c="dimmed">
                Your note goes with it.
              </Text>
            )}
          </Stack>
          {removeAnnotation.error && (
            <Text fz="xs" c="red" role="alert">
              {describeError(removeAnnotation.error) ??
                "Reconnect Semble to remove it."}
            </Text>
          )}
          <Group gap="xs" wrap="nowrap" justify="flex-end">
            <Button
              variant="light"
              color="gray"
              size="xs"
              autoFocus
              disabled={removeAnnotation.isPending}
              onClick={() => setMode(null)}
            >
              Cancel
            </Button>
            <Button
              color="red"
              size="xs"
              loading={removeAnnotation.isPending}
              onClick={() => removeAnnotation.mutate(cardId)}
            >
              Remove
            </Button>
          </Group>
        </Stack>
      )}
      {mode === "edit" && (
        <PassageNoteForm
          passage={props.passage}
          card={{ id: cardId, note }}
          onClose={() => setMode(null)}
        />
      )}
    </AnnotatorRow>
  );
}

/** Everyone who annotated a passage, you first, with their notes. */
export function AnnotatorThread(props: {
  passage: AnnotationPassage;
  myId?: string;
}) {
  const quote = passageQuote(props.passage);
  const query = useAnnotationSavers(props.passage.url, quote);
  const myCard = useAnnotationLibraryStatus(props.passage.url, quote).data
    ?.card;

  if (query.isPending) {
    return (
      <Stack gap={8}>
        <Skeleton h={48} radius="lg" />
        <Skeleton h={48} radius="lg" />
      </Stack>
    );
  }
  if (query.isError && !query.data) {
    return (
      <Text fz="xs" c="dimmed">
        Couldn't load this annotation.
      </Text>
    );
  }

  const savers = query.data.pages.flatMap((page) => page.savers);
  // Yours can be on a page that hasn't loaded
  if (myCard) {
    savers.push({
      user: myCard.author,
      cardId: myCard.id,
      note: myCard.note,
      savedAt: myCard.createdAt,
    });
  }
  // By card: offset pages can repeat an entry when one is added between loads
  const entries = [
    ...new Map(savers.map((entry) => [entry.cardId, entry])).values(),
  ].sort(
    (a, b) =>
      Number(b.user.id === props.myId) - Number(a.user.id === props.myId),
  );

  return (
    <Stack gap={8}>
      {entries.map((entry) =>
        entry.user.id === props.myId ? (
          <MyAnnotation
            key={entry.cardId}
            entry={entry}
            passage={props.passage}
          />
        ) : (
          <AnnotatorRow key={entry.cardId} entry={entry} />
        ),
      )}
      {query.hasNextPage && (
        <Button
          variant="light"
          color="gray"
          size="xs"
          w="fit-content"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </Stack>
  );
}

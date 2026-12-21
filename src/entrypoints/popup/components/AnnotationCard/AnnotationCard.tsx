import { Avatar, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { useInViewport } from "@mantine/hooks";
import {
  passageQuote,
  type AnnotationPassage as Passage,
} from "../../../../lib/annotations";
import { useAnnotators } from "../../../../lib/queries";
import { pluralize } from "../../../../lib/text";
import { AnnotationPassage } from "./AnnotationPassage";
import classes from "./AnnotationCard.module.css";

interface Props {
  annotation: Passage;
  myId?: string;
  isMine: boolean;
  /** Takes focus as it mounts, scrolling the list back to where it was */
  autoFocus?: boolean;
  onOpen: () => void;
}

export function AnnotationCard(props: Props) {
  // A long list would otherwise ask for every annotator's profile at once
  const { ref, inViewport } = useInViewport();
  const { people, label } = useAnnotators(
    props.annotation,
    { myId: props.myId, isMine: props.isMine },
    inViewport,
  );
  const quote = passageQuote(props.annotation);
  // Undercounts past the preview's cap, which lists notes first
  const noteCount = props.annotation.cards.filter((card) => card.note).length;
  const count = props.annotation.libraryCount;
  if (!quote) return null;

  return (
    <UnstyledButton
      ref={ref}
      display="block"
      w="100%"
      p="sm"
      bd="1px solid var(--mantine-color-default-border)"
      bdrs="lg"
      className={classes.root}
      autoFocus={props.autoFocus}
      onClick={props.onOpen}
    >
      <Stack gap={8}>
        <AnnotationPassage
          quote={quote}
          lineClamp={3}
          color={props.isMine ? "yellow" : "blue"}
        />
        <Group gap={6} wrap="nowrap" mih={24}>
          {people.length > 0 && (
            <Avatar.Group spacing={8}>
              {people.map((user) => (
                <Avatar
                  key={user.id}
                  src={user.avatarUrl?.replace("avatar", "avatar_thumbnail")}
                  name={user.name || user.handle}
                  alt=""
                  size={24}
                />
              ))}
            </Avatar.Group>
          )}
          <Text fz="xs" c="dimmed" lineClamp={1}>
            {label || `${count} ${pluralize(count, "annotation")}`}
          </Text>
          {noteCount > 0 && (
            <Text fz="xs" c="dimmed" flex="none">
              · {noteCount} {pluralize(noteCount, "note")}
            </Text>
          )}
        </Group>
      </Stack>
    </UnstyledButton>
  );
}

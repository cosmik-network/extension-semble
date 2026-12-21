import { ActionIcon, Avatar, Box, Group, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { passageQuote } from "../../../../lib/annotations";
import { useAnnotators, useMyProfile } from "../../../../lib/queries";
import { AnnotationPassage } from "../../../popup/components/AnnotationCard";
import type { AnchoredPassage } from "../../lib/annotationGroups";
import { BUTTON_RADIUS } from "../SelectionToolbar/SelectionToolbar";

interface Props {
  item: AnchoredPassage;
  index: number;
  total: number;
  onStep: (delta: number) => void;
}

function StepButton(props: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <ActionIcon
      variant="subtle"
      color="gray"
      size={32}
      radius={BUTTON_RADIUS}
      aria-label={props.label}
      onClick={props.onClick}
    >
      {props.children}
    </ActionIcon>
  );
}

/** Which of a merged stroke's passages the actions apply to. */
export function PassageSwitcher(props: Props) {
  const isMine = !!props.item.myCardId;
  const myId = useMyProfile().data?.id;
  const { people, label } = useAnnotators(props.item.passage, { myId, isMine });

  return (
    // No width of its own, so a long name or quote can't resize the bar
    <Box w={0} miw="100%">
      <Group gap="xs" wrap="nowrap" h={36}>
        <Group gap={0} wrap="nowrap" flex="none">
          <StepButton
            label="Previous annotation here"
            onClick={() => props.onStep(-1)}
          >
            <LuChevronLeft size={16} />
          </StepButton>
          <Text
            fz="xs"
            fw={500}
            c="dimmed"
            ta="center"
            miw={36}
            style={{ fontVariantNumeric: "tabular-nums" }}
            aria-live="polite"
          >
            {props.index + 1} of {props.total}
          </Text>
          <StepButton
            label="Next annotation here"
            onClick={() => props.onStep(1)}
          >
            <LuChevronRight size={16} />
          </StepButton>
        </Group>
        {people.length > 0 && (
          <Avatar.Group spacing={6} flex="none">
            {people.map((user) => (
              <Avatar
                key={user.id}
                src={user.avatarUrl?.replace("avatar", "avatar_thumbnail")}
                name={user.name || user.handle}
                alt=""
                size={22}
              />
            ))}
          </Avatar.Group>
        )}
        <Text fz="sm" fw={600} c="bright" truncate pr="sm" title={label}>
          {label}
        </Text>
      </Group>
      <Box px="xs" pb={6}>
        <AnnotationPassage
          quote={passageQuote(props.item.passage)}
          lineClamp={1}
          color={isMine ? "yellow" : "blue"}
        />
      </Box>
    </Box>
  );
}

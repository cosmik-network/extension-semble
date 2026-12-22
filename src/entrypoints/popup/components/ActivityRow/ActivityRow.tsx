import { useState, type ReactNode } from "react";
import { Button, Stack } from "@mantine/core";
import type { Activity } from "../../../../lib/activity";
import { pluralize } from "../../../../lib/text";
import type { CardActions } from "../CardDrawers";
import { ActivityHeader } from "./ActivityHeader";
import { ActivityPreviewCard } from "./ActivityPreviewCard";

interface Props {
  activity: Activity;
  myId?: string;
  isNew?: boolean;
  /** Sits at the end of the sentence's row, e.g. a Follow button. */
  action?: ReactNode;
  /** For the buttons on a page the activity is about. */
  cardActions: CardActions;
}

/** Someone's activity as a sentence, over cards for what it's about. */
export function ActivityRow(props: Props) {
  const { previews } = props.activity;
  const [isExpanded, setIsExpanded] = useState(false);
  // Annotations come in batches, and so can the collections someone followed
  const moreCount = previews.length - 1;
  const noun = previews[0]?.kind === "collection" ? "collection" : "annotation";

  return (
    // Top padding leaves room for the "New" tag over the header's edge
    <Stack gap="xs" pt={10} pb="lg">
      <ActivityHeader
        activity={props.activity}
        isNew={props.isNew}
        action={props.action}
      />
      {(isExpanded ? previews : previews.slice(0, 1)).map((preview) => (
        <ActivityPreviewCard
          key={preview.id}
          preview={preview}
          myId={props.myId}
          cardActions={props.cardActions}
        />
      ))}
      {moreCount > 0 && (
        <Button
          size="compact-xs"
          variant="light"
          color="gray"
          w="fit-content"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((value) => !value)}
        >
          {isExpanded ? "Hide" : "Show"} {moreCount} more{" "}
          {pluralize(moreCount, noun)}
        </Button>
      )}
    </Stack>
  );
}

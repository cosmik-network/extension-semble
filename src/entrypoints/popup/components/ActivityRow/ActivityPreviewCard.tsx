import { Anchor, Card, Group, Stack, Text } from "@mantine/core";
import { BiLink } from "react-icons/bi";
import type { ActivityLink, ActivityPreview } from "../../../../lib/activity";
import { domainFromUrl } from "../../../../lib/activeTab";
import { passageQuote } from "../../../../lib/annotations";
import { isConnectionType } from "../../../../lib/connections";
import type { SimilarUrl } from "../../../../lib/library";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { pluralize } from "../../../../lib/text";
import { AnnotationPassage } from "../AnnotationCard";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem";
import { RelatedItem } from "../RelatedItem";
import classes from "./ActivityRow.module.css";

interface Props {
  preview: ActivityPreview;
  myId?: string;
  onSavePage: (page: SimilarUrl) => void;
}

/** What an activity is about: a page, passage, collection or connection. */
export function ActivityPreviewCard(props: Props) {
  const { preview } = props;

  if (preview.kind === "page") {
    return (
      <RelatedItem
        item={preview.page}
        onSave={() => props.onSavePage(preview.page)}
      />
    );
  }

  if (preview.kind === "passage") {
    const { card } = preview;
    return (
      <Card
        component="a"
        href={sembleAnnotationUrl(card.cid)}
        target="_blank"
        rel="noreferrer"
        withBorder
        radius="lg"
        p="xs"
        c="inherit"
        className={classes.item}
      >
        <Stack gap={6}>
          <Text c="blue" fw={500} fz="xs" lineClamp={1}>
            {domainFromUrl(card.url)}
          </Text>
          <AnnotationPassage
            quote={passageQuote(card)}
            lineClamp={3}
            color={card.author.id === props.myId ? "yellow" : "blue"}
          />
          {card.note && (
            <Text fz="xs" c="dimmed" fs="italic" lineClamp={3}>
              {card.note}
            </Text>
          )}
        </Stack>
      </Card>
    );
  }

  if (preview.kind === "collection") {
    const { collection } = preview;
    return (
      <Card
        component="a"
        href={collection.href}
        target="_blank"
        rel="noreferrer"
        withBorder
        radius="lg"
        p="xs"
        c="inherit"
        className={classes.item}
      >
        <Text fz="sm" fw={600} c="bright" lineClamp={1}>
          {collection.name}
        </Text>
        {collection.description && (
          <Text fz="xs" c="dimmed" lineClamp={2}>
            {collection.description}
          </Text>
        )}
        <Text fz="xs" fw={500} c="dimmed" mt={4}>
          {collection.cardCount} {pluralize(collection.cardCount, "card")}
        </Text>
      </Card>
    );
  }

  const config =
    preview.type && isConnectionType(preview.type)
      ? CONNECTION_TYPE_CONFIG[preview.type]
      : undefined;
  const Icon = config?.icon ?? BiLink;
  return (
    <Card withBorder radius="lg" p="xs">
      <Stack gap={4}>
        <EndLink link={preview.source} />
        <Group gap={4} wrap="nowrap" c="dimmed">
          <Icon size={12} aria-hidden />
          <Text fz="xs">{config?.label ?? "Links to"}</Text>
        </Group>
        <EndLink link={preview.target} />
      </Stack>
    </Card>
  );
}

function EndLink(props: { link: ActivityLink }) {
  return (
    <Anchor
      href={props.link.href}
      target="_blank"
      rel="noreferrer"
      fz="sm"
      fw={500}
      c="bright"
      lineClamp={2}
    >
      {props.link.title}
    </Anchor>
  );
}

import { Card, Stack, Text, ThemeIcon } from "@mantine/core";
import { IoArrowDown } from "react-icons/io5";
import type {
  ActivityCollection,
  ActivityPreview,
} from "../../../../lib/activity";
import {
  passageQuote,
  type AnnotationCard,
} from "../../../../lib/annotations";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { pluralize } from "../../../../lib/text";
import { getRelativeTime } from "../../../../lib/time";
import { AnnotationPassage, Clamped } from "../AnnotationCard";
import type { CardActions } from "../CardDrawers";
import { CollectionPreviews } from "../CollectionsDrawer";
import { ConnectionLabel } from "../ConnectionItem";
import { PageSource } from "../PassageForms";
import { RelatedItem } from "../RelatedItem";
import linkClasses from "../../styles/linkCard.module.css";
import classes from "./ActivityRow.module.css";

interface Props {
  preview: ActivityPreview;
  myId?: string;
  cardActions: CardActions;
}

/** What an activity is about: a page, passage, collection or connection. */
export function ActivityPreviewCard(props: Props) {
  const { preview } = props;
  switch (preview.kind) {
    case "page":
      return <RelatedItem item={preview.page} actions={props.cardActions} />;
    case "passage":
      return (
        <PassageCard
          card={preview.card}
          isMine={preview.card.author.id === props.myId}
        />
      );
    case "collection":
      return <CollectionCard collection={preview.collection} />;
    case "connection":
      return (
        <Card withBorder radius="lg" p="xs" className={classes.panel}>
          <Stack gap="xs">
            <ActivityPreviewCard {...props} preview={preview.source} />
            {/* The arrow stands alone when the connection has no type */}
            <Stack gap="xs" align="center">
              <ThemeIcon size="sm" radius="xl" variant="light" color="gray">
                <IoArrowDown aria-hidden />
              </ThemeIcon>
              <ConnectionLabel type={preview.type} />
            </Stack>
            <ActivityPreviewCard {...props} preview={preview.target} />
          </Stack>
        </Card>
      );
  }
}

/** An annotation: the quote, its note, then the page it's on. */
function PassageCard(props: { card: AnnotationCard; isMine: boolean }) {
  const { card } = props;
  const quote = passageQuote(card);
  return (
    <Card withBorder radius="lg" p="xs" pos="relative">
      {/* Beside the quote, not around it: that has a Read more button */}
      <a
        href={sembleAnnotationUrl(card.cid)}
        target="_blank"
        rel="noreferrer"
        aria-label={quote || card.url}
        className={linkClasses.link}
      />
      <Stack gap="sm">
        <Stack gap={6}>
          <AnnotationPassage
            quote={quote}
            color={props.isMine ? "yellow" : "blue"}
          />
          {card.note && (
            <Clamped>
              <Text
                fz="sm"
                c="gray"
                fs="italic"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {card.note}
              </Text>
            </Clamped>
          )}
        </Stack>
        <PageSource url={card.url} linkClassName={linkClasses.actions} />
      </Stack>
    </Card>
  );
}

function CollectionCard(props: { collection: ActivityCollection }) {
  const { collection } = props;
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
      className={linkClasses.card}
    >
      <Stack gap="xs">
        <Stack gap={0}>
          <Text
            fz="sm"
            fw={500}
            c={collection.isOpen ? "green" : "bright"}
            lineClamp={1}
          >
            {collection.name}
          </Text>
          {collection.description && (
            <Text fz="xs" c="dimmed" lineClamp={3}>
              {collection.description}
            </Text>
          )}
        </Stack>
        <CollectionPreviews
          collectionId={collection.id}
          cardCount={collection.cardCount}
        />
        <Text fz="xs" c="dimmed">
          {collection.cardCount} {pluralize(collection.cardCount, "card")}
          {collection.updatedAt &&
            ` · ${getRelativeTime(collection.updatedAt)}`}
        </Text>
      </Stack>
    </Card>
  );
}

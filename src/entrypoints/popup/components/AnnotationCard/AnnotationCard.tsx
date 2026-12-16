import type { MouseEvent } from "react";
import { ActionIcon, Card, Group, Stack, Tooltip } from "@mantine/core";
import { LuExternalLink } from "react-icons/lu";
import { browser } from "wxt/browser";
import {
  SHOW_PASSAGE_MESSAGE,
  type ShowPassageMessage,
} from "../../../../lib/annotationFlow";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { AnnotationNotes } from "./AnnotationNotes";
import { AnnotationPassage } from "./AnnotationPassage";
import classes from "./AnnotationCard.module.css";

/**
 * An annotated passage on the current page, like the web app's annotation
 * card without its action row (as with the Related tab's cards): the
 * highlighted quote and its notes, which stay open since nothing toggles
 * them. A click on the card shows the passage in the article; an icon opens it on Semble. The web card's source row is
 * left out too — every passage here is on this page.
 */
export function AnnotationCard(props: {
  annotation: Passage;
  /** Lit briefly, when a page click brought the reader here */
  flash?: boolean;
}) {
  // A click on the card itself (not a link, button or selected text) takes the
  // article to this passage
  const showInArticle = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a, button")) return;
    if (window.getSelection()?.toString()) return;
    const message: ShowPassageMessage = {
      type: SHOW_PASSAGE_MESSAGE,
      cid: props.annotation.cid,
    };
    void browser.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => tab?.id && browser.tabs.sendMessage(tab.id, message))
      .catch(() => {});
  };

  const quote =
    props.annotation.selectors.find(
      (selector) => selector.type === "TextQuoteSelector",
    )?.exact ?? "";
  const notes = props.annotation.cards.filter((card) => card.note);
  if (!quote) return null;

  return (
    <Card
      component="article"
      withBorder
      radius="lg"
      p="sm"
      className={classes.root}
      onClick={showInArticle}
      data-passage-cid={props.annotation.cid}
      data-flash={props.flash || undefined}
    >
      <Stack gap="xs">
        <Group align="flex-start" wrap="nowrap" gap="xs">
          <div style={{ flex: 1, minWidth: 0 }}>
            <AnnotationPassage quote={quote} />
          </div>
          <Tooltip label="Open in Semble" withArrow>
            <ActionIcon
              component="a"
              href={sembleAnnotationUrl(props.annotation.cid)}
              target="_blank"
              rel="noreferrer"
              variant="subtle"
              color="gray"
              size="sm"
              aria-label="Open in Semble"
            >
              <LuExternalLink size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>
        {notes.length > 0 && (
          <AnnotationNotes
            url={props.annotation.url}
            quote={quote}
            cid={props.annotation.cid}
            previewNotes={notes}
          />
        )}
      </Stack>
    </Card>
  );
}

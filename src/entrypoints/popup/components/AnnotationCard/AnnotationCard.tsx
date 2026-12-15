import { Card, Stack } from "@mantine/core";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { AnnotationNotes } from "./AnnotationNotes";
import { AnnotationPassage } from "./AnnotationPassage";
import classes from "./AnnotationCard.module.css";

/**
 * An annotated passage on the current page, like the web app's annotation
 * card without its action row (as with the Related tab's cards): the
 * highlighted quote and its notes, which stay open since nothing toggles
 * them. The card opens the passage on Semble. The web card's source row is
 * left out too — every passage here is on this page.
 */
export function AnnotationCard(props: {
  annotation: Passage;
  /** Lit briefly, when a page click brought the reader here */
  flash?: boolean;
}) {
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
      data-passage-cid={props.annotation.cid}
      data-flash={props.flash || undefined}
    >
      <a
        href={sembleAnnotationUrl(props.annotation.cid)}
        target="_blank"
        rel="noreferrer"
        className={classes.link}
        aria-label={quote}
      />
      <Stack gap="xs">
        <AnnotationPassage quote={quote} />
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

import { useState, type MouseEvent } from "react";
import { browser } from "wxt/browser";
import {
  SHOW_PASSAGE_MESSAGE,
  type ShowPassageMessage,
} from "../../../../lib/annotationFlow";
import {
  ActionIcon,
  Anchor,
  Card,
  Group,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { LuChevronDown, LuChevronUp, LuExternalLink } from "react-icons/lu";
import type { AnnotationPassage as Passage } from "../../../../lib/annotations";
import sembleLogo from "../../../../assets/semble.svg";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { pluralize } from "../../../../lib/text";
import { AnnotationConnections } from "./AnnotationConnections";
import { AnnotationNotes } from "./AnnotationNotes";
import { AnnotationPassage } from "./AnnotationPassage";
import classes from "./AnnotationCard.module.css";

/**
 * An annotated passage on the current page, like the web app's annotation
 * card without its action row (as with the Related tab's cards): the
 * highlighted quote and its notes, which stay open since nothing toggles
 * them. An icon opens the passage on Semble; the card itself isn't a link, so a stray click does nothing. The web card's source row is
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
  const [showConnections, setShowConnections] = useState(false);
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
      onClick={showInArticle}
    >
      <Stack gap="xs">
        <AnnotationPassage quote={quote} />
        <Group gap="md">
          <SavesLink
            cid={props.annotation.cid}
            count={props.annotation.libraryCount}
          />
          <ConnectionsToggle
            count={props.annotation.connectionCount ?? 0}
            isOpen={showConnections}
            onToggle={() => setShowConnections((open) => !open)}
          />
        </Group>
        {showConnections && (
          <AnnotationConnections url={props.annotation.url} quote={quote} />
        )}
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

/**
 * "2 saves" and the greyed Semble mark as one link to the passage on Semble.
 * The tooltip names the destination.
 */
function SavesLink(props: { cid: string; count: number }) {
  return (
    <Tooltip label="Open in Semble" withArrow>
      <Anchor
        href={sembleAnnotationUrl(props.cid)}
        target="_blank"
        rel="noreferrer"
        fz="xs"
        c="dimmed"
        underline="hover"
        display="inline-flex"
        className={classes.saves}
      >
        {props.count} {pluralize(props.count, "save")}
        <img
          src={sembleLogo}
          alt=""
          width={13}
          height={13}
          className={classes.semble}
        />
      </Anchor>
    </Tooltip>
  );
}

/** "3 connections" with a chevron: opens or closes the list. None to open at 0. */
function ConnectionsToggle(props: {
  count: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const label = `${props.count} ${pluralize(props.count, "connection")}`;
  if (props.count === 0) {
    return (
      <Text fz="xs" c="dimmed">
        {label}
      </Text>
    );
  }
  const Chevron = props.isOpen ? LuChevronUp : LuChevronDown;
  return (
    <UnstyledButton
      onClick={props.onToggle}
      aria-expanded={props.isOpen}
      aria-label={`${props.isOpen ? "Hide" : "Show"} ${label}`}
      fz="xs"
      c="dimmed"
      style={{ display: "flex", alignItems: "center", gap: 2 }}
    >
      {label}
      <Chevron size={13} />
    </UnstyledButton>
  );
}

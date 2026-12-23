import { Divider, Stack } from "@mantine/core";
import { useState } from "react";
import {
  passageQuote,
  type AnnotationPassage as Passage,
} from "../../../../lib/annotations";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import {
  showPassageOnPage,
  type ShowPassageFailure,
} from "../../../../lib/showPassage";
import { pluralize } from "../../../../lib/text";
import { AnnotationPassage } from "../AnnotationCard";
import { AnnotationConnections } from "./AnnotationConnections";
import { AnnotatorThread } from "./AnnotatorThread";
import { PanelView } from "./PanelView";
import { PassageActions } from "./PassageActions";
import { PassageDrawers } from "./PassageDrawers";
import { ShowPassageNotice } from "./ShowPassageNotice";

interface Props {
  passage: Passage;
  /** The page the panel is showing */
  pageUrl: string;
  myId?: string;
  isMine: boolean;
  onBack: () => void;
}

export function AnnotationDetails(props: Props) {
  const [opened, setOpened] = useState<{ kind: "save" | "connect" } | null>(
    null,
  );
  // Only the opening it was made for: a form dismissed while saving calls it
  // later, when the other drawer may be open
  const closeDrawer = () =>
    setOpened((current) => (current === opened ? null : current));
  const [saveTitle, setSaveTitle] = useState("");
  const status = useAnnotationLibraryStatus(
    props.passage.url,
    passageQuote(props.passage),
  );
  const [showFailure, setShowFailure] = useState<ShowPassageFailure>();
  const showOnPage = () => {
    setShowFailure(undefined);
    void showPassageOnPage(
      props.passage,
      props.isMine,
      props.pageUrl,
    ).then(setShowFailure);
  };
  const count = props.passage.libraryCount;
  return (
    <PanelView
      title={`${count} ${pluralize(count, "annotation")}`}
      backLabel="Back to all annotations"
      onBack={props.onBack}
    >
      <Stack gap="md">
        <Stack gap="sm">
          <AnnotationPassage
            quote={passageQuote(props.passage)}
            color={props.isMine ? "yellow" : "blue"}
          />
          <PassageActions
            passage={props.passage}
            onSave={() => {
              setSaveTitle(
                status.data?.card ? "Update annotation" : "Save annotation",
              );
              setOpened({ kind: "save" });
            }}
            onConnect={() => setOpened({ kind: "connect" })}
            onShowOnPage={showOnPage}
          />
          {showFailure && (
            <ShowPassageNotice
              failure={showFailure}
              onDismiss={() => setShowFailure(undefined)}
            />
          )}
        </Stack>
        <Divider />
        <AnnotatorThread passage={props.passage} myId={props.myId} />
        {!!props.passage.connectionCount && (
          <AnnotationConnections passage={props.passage} />
        )}
      </Stack>
      <PassageDrawers
        passage={props.passage}
        opened={opened?.kind ?? null}
        saveTitle={saveTitle}
        onClose={closeDrawer}
      />
    </PanelView>
  );
}

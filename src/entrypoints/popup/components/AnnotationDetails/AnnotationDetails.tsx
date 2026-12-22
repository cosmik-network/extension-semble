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
import { ConnectPassageForm, SavePassageForm } from "../PassageForms";
import { AnnotationConnections } from "./AnnotationConnections";
import { AnnotatorThread } from "./AnnotatorThread";
import { PanelView } from "./PanelView";
import { PassageActions } from "./PassageActions";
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
  const [action, setAction] = useState<"save" | "connect" | null>(null);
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
  const closeAction = () => setAction(null);

  if (action === "save") {
    return (
      <PanelView
        key="save"
        title={status.data?.card ? "Update annotation" : "Save annotation"}
        backLabel="Back to the annotation"
        onBack={closeAction}
        hasPinnedFooter
      >
        <SavePassageForm passage={props.passage} onClose={closeAction} />
      </PanelView>
    );
  }
  if (action === "connect") {
    return (
      <PanelView
        key="connect"
        title="New connection"
        backLabel="Back to the annotation"
        onBack={closeAction}
        hasPinnedFooter
      >
        <ConnectPassageForm passage={props.passage} onClose={closeAction} />
      </PanelView>
    );
  }

  const count = props.passage.libraryCount;
  return (
    <PanelView
      key="details"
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
            onSave={() => setAction("save")}
            onConnect={() => setAction("connect")}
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
    </PanelView>
  );
}

import { Alert, Button, Stack, Text } from "@mantine/core";
import { requestAnnotationAccess } from "../../../../lib/annotationAccess";
import type { ShowPassageFailure } from "../../../../lib/showPassage";

const MESSAGES: Record<ShowPassageFailure, string> = {
  "other-page":
    "This annotation is on another page. Go back to that page and try again.",
  semble: "Semble can't show annotations on its own site.",
  off: "Annotations are off, so Semble can't show this on the page.",
  blocked:
    "Semble is turned off on this site. You can change that in Settings.",
  hidden:
    "Annotations like this one are hidden on pages. You can show them in Settings, under Annotations.",
  unreachable:
    "Semble can't reach this page. Reloading may help, but some pages don't allow extensions.",
  "not-loaded":
    "This page hasn't loaded this annotation yet. Reload the page and try again.",
  missing:
    "Couldn't find this passage on the page. The text may have changed, or may still be loading.",
};

/** Why "Show on page" did nothing, and what to do about it. */
export function ShowPassageNotice(props: {
  failure: ShowPassageFailure;
  onDismiss: () => void;
}) {
  function turnOn() {
    // Straight from the click: the browser only prompts during the gesture
    void requestAnnotationAccess().then(
      (granted) => {
        if (granted) props.onDismiss();
      },
      () => {
        // Refused: the notice stays, and still says why
      },
    );
  }

  return (
    <Alert
      color="gray"
      variant="light"
      p="xs"
      role="status"
      withCloseButton
      closeButtonLabel="Dismiss"
      onClose={props.onDismiss}
    >
      <Stack gap="xs" align="flex-start">
        <Text fz="xs">{MESSAGES[props.failure]}</Text>
        {props.failure === "off" && (
          <Button size="xs" onClick={turnOn}>
            Turn on annotations
          </Button>
        )}
      </Stack>
    </Alert>
  );
}

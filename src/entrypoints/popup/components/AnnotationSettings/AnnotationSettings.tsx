import { Card, Stack, Switch, Text } from "@mantine/core";
import { useState } from "react";
import {
  annotationPromptDismissedStore,
  removeAnnotationAccess,
  requestAnnotationAccess,
} from "../../../../lib/annotationAccess";
import {
  annotationVisibilityStore,
  DEFAULT_ANNOTATION_VISIBILITY,
  selectionToolbarStore,
} from "../../../../lib/annotationSettings";
import {
  useAnnotationAccess,
  useStoredValue,
} from "../../../../lib/hooks";

const switchStyles = { body: { justifyContent: "space-between" } };

/**
 * Annotations on or off, then how they behave: whether selecting text shows
 * the Annotate button, and which annotations are drawn on pages. On and off
 * is the site access they need, granted through the browser's prompt and
 * given back when they're turned off, so nothing runs on pages meanwhile.
 */
export function AnnotationSettings() {
  const hasAccess = useAnnotationAccess();
  const [wasDeclined, setWasDeclined] = useState(false);
  const [showToolbar, setShowToolbar] = useStoredValue(
    selectionToolbarStore,
    true,
  );
  const [visibility, setVisibility] = useStoredValue(
    annotationVisibilityStore,
    DEFAULT_ANNOTATION_VISIBILITY,
  );

  function toggle(on: boolean) {
    setWasDeclined(false);
    if (on) {
      // Straight from the click: the browser only prompts during the gesture
      void requestAnnotationAccess().then(
        (granted) => setWasDeclined(!granted),
        () => setWasDeclined(true),
      );
    } else {
      void removeAnnotationAccess();
      // Turned off on purpose: the popup shouldn't offer them again
      void annotationPromptDismissedStore().setValue(true);
    }
  }

  const isOff = hasAccess === false;

  return (
    <Stack gap="md">
      {/* The master switch, set apart: the ones below are its options */}
      <Card withBorder radius="lg" p="sm">
        <Stack gap={4}>
          <Switch
            size="md"
            labelPosition="left"
            label="Annotate on websites"
            description={
              isOff
                ? "Turning them on asks your browser to let Semble read and change data on all websites. Everything else works without."
                : "Semble can annotate any site, except sites you’ve turned it off on. Turning this off gives the access back."
            }
            // Off until the browser answers, rather than flickering on
            checked={hasAccess === true}
            disabled={hasAccess === undefined}
            onChange={(e) => toggle(e.currentTarget.checked)}
            styles={{
              ...switchStyles,
              label: { fontWeight: 600 },
            }}
          />
          {wasDeclined && (
            <Text fz="xs" c="red">
              Annotations stay off until the browser's prompt is allowed.
            </Text>
          )}
        </Stack>
      </Card>
      <Switch
        disabled={isOff}
        labelPosition="left"
        label="Show when you select text"
        description="You can also right-click a selection and choose Annotate selection."
        checked={showToolbar}
        onChange={(e) => setShowToolbar(e.currentTarget.checked)}
        styles={switchStyles}
      />
      <Switch
        disabled={isOff}
        labelPosition="left"
        label="Show your annotations on pages"
        description="Passages you annotated are marked in yellow."
        checked={visibility.mine}
        onChange={(e) => {
          const mine = e.currentTarget.checked;
          // From what's stored, so the other switch's value isn't lost
          setVisibility((current) => ({ ...current, mine }));
        }}
        styles={switchStyles}
      />
      <Switch
        disabled={isOff}
        labelPosition="left"
        label="Show other people's annotations"
        description="Passages only others annotated are marked in blue."
        checked={visibility.others}
        onChange={(e) => {
          const others = e.currentTarget.checked;
          setVisibility((current) => ({ ...current, others }));
        }}
        styles={switchStyles}
      />
    </Stack>
  );
}

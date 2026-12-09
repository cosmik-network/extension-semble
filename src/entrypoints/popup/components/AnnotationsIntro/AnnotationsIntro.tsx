import { Box, Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { useState } from "react";
import { IoMdCheckmark } from "react-icons/io";
import {
  annotationPromptDismissedStore,
  requestAnnotationAccess,
} from "../../../../lib/annotationAccess";
import classes from "./AnnotationsIntro.module.css";

const BENEFITS = [
  "Selecting text shows the Semble toolbar",
  "Annotations appear on the pages they're from",
  "Semble only gets the text you annotate",
];

/**
 * Offers annotations, which need access to every site: an optional
 * permission, so the browser asks only when someone turns them on here.
 * Granting it hides this (the popup watches the permission); Not now hides
 * it for good, and Settings can still turn annotations on.
 */
export function AnnotationsIntro() {
  const [wasDeclined, setWasDeclined] = useState(false);

  function turnOn() {
    // Straight from the click: the browser only prompts during the gesture
    void requestAnnotationAccess().then(
      (granted) => setWasDeclined(!granted),
      () => setWasDeclined(true),
    );
  }

  return (
    <Stack gap={4} style={{ flex: 1, minHeight: 0 }}>
      {/* Scrolls on a short screen, so the footer below never gets clipped */}
      <Box style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <Card withBorder radius="lg" p="sm">
          <Stack gap="xs">
            <Text fz="xs" c="dimmed">
              Annotations
            </Text>

            <Title order={2} fz="lg">
              Annotate what matters on any page
            </Title>
            <Text fz="sm">
              Select text and save it with one click. You'll see your{" "}
              <span className={classes.mark}>annotations</span> when you come
              back, along with passages other readers marked.
            </Text>

            <Card radius="md" p="xs" bg="var(--mantine-color-default-hover)">
              <Stack gap="xs">
                <Text fz="xs" fw={600} c="bright">
                  With this on
                </Text>
                {BENEFITS.map((benefit) => (
                  <Group key={benefit} gap="xs" wrap="nowrap" align="flex-start">
                    <Text c="green" lh={1} mt={2}>
                      <IoMdCheckmark size={14} />
                    </Text>
                    <Text fz="sm">{benefit}</Text>
                  </Group>
                ))}
              </Stack>
            </Card>

            <Text fz="xs" c="dimmed">
              Your browser will ask to let Semble “read and change data on all
              websites”. You can limit sites later in Settings.
            </Text>
            {wasDeclined && (
              <Text fz="xs" c="red">
                Annotations stay off until the browser's prompt is allowed.
              </Text>
            )}

            <Stack gap={6}>
              <Button radius="xl" onClick={turnOn}>
                Turn on annotations
              </Button>
              <Button
                radius="xl"
                variant="subtle"
                color="gray"
                onClick={() =>
                  void annotationPromptDismissedStore().setValue(true)
                }
              >
                Not now
              </Button>
            </Stack>
          </Stack>
        </Card>
      </Box>

      <Text fz="xs" c="dimmed" ta="center" pb="xs">
        Everything else keeps working if you skip this.
      </Text>
    </Stack>
  );
}

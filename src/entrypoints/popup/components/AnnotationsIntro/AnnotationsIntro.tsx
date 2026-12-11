import {
  Box,
  Button,
  Card,
  Flex,
  Group,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useState } from "react";
import { LuBan, LuEye, LuHighlighter } from "react-icons/lu";
import {
  annotationPromptDismissedStore,
  requestAnnotationAccess,
} from "../../../../lib/annotationAccess";
import classes from "./AnnotationsIntro.module.css";

const BENEFITS = [
  { icon: LuHighlighter, text: "Selecting text shows the Semble toolbar" },
  { icon: LuEye, text: "Choose whether to see yours, others’, or both" },
  { icon: LuBan, text: "Turn it off on any site you don’t want it on" },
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
    // Scrolls on a short screen, so the buttons never get clipped
    <Box style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      <Stack gap="xs">
        <Title order={2} fz="lg">
          Annotate as you read
        </Title>
        <Text fz="sm">
          Save what you read with one click. Your{" "}
          <span className={classes.mark}>annotations</span> show up when
          you come back, along with ones from other readers.
        </Text>

        <Card radius="md" p="xs" bg="var(--mantine-color-default-hover)">
          <Stack gap="xs">
            <Text fz="xs" fw={600} c="bright">
              How it works
            </Text>
            {BENEFITS.map((benefit) => (
              <Group
                key={benefit.text}
                gap="xs"
                wrap="nowrap"
                align="flex-start"
              >
                {/* One text line tall, so the icon centers on the first line */}
                <Flex
                  h="calc(var(--mantine-font-size-sm) * var(--mantine-line-height-md))"
                  align="center"
                  c="dimmed"
                >
                  <benefit.icon size={14} />
                </Flex>
                <Text fz="sm">{benefit.text}</Text>
              </Group>
            ))}
          </Stack>
        </Card>

        <Text fz="xs" c="dimmed">
          Your browser will ask for access to all websites. Semble only
          uses it to find and save annotations.
        </Text>
        {wasDeclined && (
          <Text fz="xs" c="red">
            Annotations stay off until the browser’s prompt is allowed.
          </Text>
        )}

        <Stack gap={6} mt="md">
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
    </Box>
  );
}

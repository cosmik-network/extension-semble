import {
  Alert,
  Button,
  Divider,
  Group,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { useState } from "react";
import { BiSolidChevronDown } from "react-icons/bi";
import {
  passageQuote,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import type {
  ConnectionEndpoint,
  ConnectionType,
} from "../../../../lib/connections";
import type { ConnectionTarget } from "../../../../lib/connectionTargets";
import { describeError } from "../../../../lib/errors";
import {
  useCreateConnection,
  useResolvePassageCard,
} from "../../../../lib/mutations";
import { useDrawerBusy } from "../BottomDrawer/drawerBusy";
import { ConnectionTypeSelector } from "../ConnectionComposer/ConnectionTypeSelector";
import { TargetPicker } from "../ConnectionComposer/TargetPicker";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem/connectionTypeConfig";
import { NoteEditor } from "../NoteEditor";
import { ConnectSource } from "./PassageSource";

interface Props {
  passage: AnnotationPassage;
  onClose: () => void;
}

/**
 * Connects a passage to another page or passage, laid out like the popup's composer and
 * the web app's connection drawer: source, the type/swap pill, the target,
 * then a note. Annotations connect by your own card on them, so one is saved
 * first if you haven't annotated the passage yet.
 */
export function ConnectPassageForm(props: Props) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [target, setTarget] = useState<ConnectionTarget | undefined>();
  const [connectionType, setConnectionType] =
    useState<ConnectionType>("RELATED");
  const [note, setNote] = useState("");

  const resolveCard = useResolvePassageCard();
  const createConnection = useCreateConnection();
  const isPending = resolveCard.isPending || createConnection.isPending;
  useDrawerBusy(isPending);

  const isSamePassage =
    !!target?.passage &&
    target.url === props.passage.url &&
    passageQuote(target.passage) === passageQuote(props.passage);

  const error = resolveCard.error ?? createConnection.error;
  const errorText = error
    ? (describeError(error) ?? "Reconnect Semble from the extension to connect.")
    : undefined;

  // An error is about the target it was for, and the attempt it came from
  function clearErrors() {
    resolveCard.reset();
    createConnection.reset();
  }

  function changeTarget(next: ConnectionTarget | undefined) {
    if (isPending) return;
    clearErrors();
    setTarget(next);
  }

  async function handleSubmit() {
    if (!target) return;
    clearErrors();
    try {
      const passageEnd: ConnectionEndpoint = {
        type: "CARD",
        value: await resolveCard.mutateAsync({
          url: props.passage.url,
          selectors: props.passage.selectors,
        }),
      };
      const targetEnd: ConnectionEndpoint = target.passage
        ? {
            type: "CARD",
            value: await resolveCard.mutateAsync(target.passage),
          }
        : { type: "URL", value: target.url };
      await createConnection.mutateAsync({
        source: isFlipped ? targetEnd : passageEnd,
        target: isFlipped ? passageEnd : targetEnd,
        connectionType,
        note,
      });
      props.onClose();
    } catch {
      // Surfaced via the mutations' error state
    }
  }

  const passageRow = <ConnectSource passage={props.passage} />;
  const targetRow = (
    <TargetPicker
      label={isFlipped ? "From" : "To"}
      selected={target}
      onSelect={changeTarget}
    />
  );

  return (
    // Fills a drawer, and grows past it when long
    <Stack gap="sm" flex="1 0 auto">
      {errorText && (
        <Alert color="red" variant="light">
          {errorText}
        </Alert>
      )}

      <Stack gap={0}>
        {isFlipped ? targetRow : passageRow}
        <Divider orientation="vertical" size="md" h={16} mx="auto" />
        <ConnectionTypeSelector
          value={connectionType}
          onChange={setConnectionType}
          onSwap={() => setIsFlipped((flipped) => !flipped)}
          swapDisabled={!target}
        />
        <Stack align="center" gap={0}>
          <Divider orientation="vertical" size="md" h={16} mx="auto" />
          <ThemeIcon
            size="xs"
            color="var(--mantine-color-disabled-border)"
            c="gray"
            radius="xl"
          >
            <BiSolidChevronDown size={12} />
          </ThemeIcon>
        </Stack>
        {isFlipped ? passageRow : targetRow}
      </Stack>

      <NoteEditor
        value={note}
        onChange={setNote}
        placeholder={CONNECTION_TYPE_CONFIG[connectionType].notePlaceholder}
      />

      {isSamePassage && (
        <Text fz="xs" c="red">
          Can't connect an annotation to itself.
        </Text>
      )}

      {/* Pinned to the bottom edge while the form scrolls under it */}
      <Group
        gap="xs"
        wrap="nowrap"
        pos="sticky"
        bottom={-12}
        mt="auto"
        mb={-12}
        py="sm"
        bg="var(--mantine-color-body)"
        style={{ zIndex: 1 }}
      >
        <Button
          radius="md"
          variant="light"
          color="gray"
          disabled={isPending}
          onClick={props.onClose}
        >
          Cancel
        </Button>
        <Button
          radius="md"
          style={{ flex: 1 }}
          loading={isPending}
          disabled={!target || isSamePassage}
          onClick={() => void handleSubmit()}
        >
          Create
        </Button>
      </Group>
    </Stack>
  );
}

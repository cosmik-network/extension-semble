import {
  Alert,
  Button,
  Divider,
  Group,
  Stack,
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
import { describeError } from "../../../../lib/errors";
import {
  useAddAnnotation,
  useCreateConnection,
} from "../../../../lib/mutations";
import { useAnnotationLibraryStatus } from "../../../../lib/queries";
import { useDrawerBusy } from "../BottomDrawer/drawerBusy";
import { ConnectionTypeSelector } from "../ConnectionComposer/ConnectionTypeSelector";
import {
  TargetPicker,
  type SelectedTarget,
} from "../ConnectionComposer/TargetPicker";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem/connectionTypeConfig";
import { NoteEditor } from "../NoteEditor";
import { ConnectSource } from "./PassageSource";

interface Props {
  passage: AnnotationPassage;
  onClose: () => void;
}

/**
 * Connects a passage to another page, laid out like the popup's composer and
 * the web app's connection drawer: source, the type/swap pill, the target,
 * then a note. Annotations connect by your own card on them, so one is saved
 * first if you haven't annotated the passage yet.
 */
export function ConnectPassageForm(props: Props) {
  const quote = passageQuote(props.passage);
  const [isFlipped, setIsFlipped] = useState(false);
  const [target, setTarget] = useState<SelectedTarget | undefined>();
  const [connectionType, setConnectionType] =
    useState<ConnectionType>("RELATED");
  const [note, setNote] = useState("");

  const status = useAnnotationLibraryStatus(props.passage.url, quote);
  // The card saved for a first try whose connection then failed, so a retry
  // connects it instead of saving another
  const [savedCardId, setSavedCardId] = useState<string | undefined>();
  const addAnnotation = useAddAnnotation();
  const createConnection = useCreateConnection();
  const isPending = addAnnotation.isPending || createConnection.isPending;
  useDrawerBusy(isPending);

  const error = status.error ?? addAnnotation.error ?? createConnection.error;
  const errorText = error
    ? (describeError(error) ?? "Reconnect Semble from the extension to connect.")
    : undefined;

  async function handleSubmit() {
    // Only once it's known whether you have a card: guessing "no" would
    // save a second one
    if (!target || !status.data) return;
    try {
      let cardId = savedCardId ?? status.data.card?.id;
      if (!cardId) {
        cardId = (
          await addAnnotation.mutateAsync({
            url: props.passage.url,
            selectors: props.passage.selectors,
          })
        ).annotationCardId;
        setSavedCardId(cardId);
      }
      const passageEnd: ConnectionEndpoint = { type: "CARD", value: cardId };
      const targetEnd: ConnectionEndpoint = { type: "URL", value: target.url };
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
  const targetRow = <TargetPicker selected={target} onSelect={setTarget} />;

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
          disabled={!target || !status.data}
          onClick={() => void handleSubmit()}
        >
          Create
        </Button>
      </Group>
    </Stack>
  );
}

import { useState } from "react";
import {
  Alert,
  Button,
  Divider,
  Group,
  ScrollArea,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { BiSolidChevronDown } from "react-icons/bi";
import { useDrawerBusy } from "../BottomDrawer/drawerBusy";
import type {
  ConnectionEndpoint,
  ConnectionType,
} from "../../../../lib/connections";
import type { ConnectionTarget } from "../../../../lib/connectionTargets";
import { describeError } from "../../../../lib/errors";
import type { UrlMetadata } from "../../../../lib/library";
import {
  useCreateConnection,
  useResolvePassageCard,
} from "../../../../lib/mutations";
import { queryKeys } from "../../../../lib/queries/queryKeys";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem";
import { NoteEditor } from "../NoteEditor";
import { ConnectionTypeSelector } from "./ConnectionTypeSelector";
import { PageRow } from "./PageRow";
import { TargetPicker } from "./TargetPicker";

interface Props {
  url: string;
  /**
   * The page's title and image, when it isn't the current page: it then goes
   * without the "This page" badge.
   */
  metadata?: UrlMetadata;
  /** The other end to start with; it can still be swapped for another. */
  initialTarget?: ConnectionTarget;
  onClose: () => void;
  /** Called after a connection is successfully created (distinct from cancel). */
  onCreated: () => void;
}

/** Canonical form for the "same page" check (e.g. adds the trailing slash). */
function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString();
  } catch {
    return url;
  }
}

/**
 * Inline form for creating a connection, mirroring the web app's
 * AddConnectionForm layout: source card, a connector line down to the
 * type-picker/swap pill, a chevron pointing at the target, then the note.
 * The source is always the top card; swapping reorders the cards so the
 * current page can be either end.
 */
export function ConnectionComposer(props: Props) {
  const [flipped, setFlipped] = useState(false);
  const [target, setTarget] = useState<ConnectionTarget | undefined>(
    props.initialTarget,
  );
  const [connectionType, setConnectionType] =
    useState<ConnectionType>("RELATED");
  const [note, setNote] = useState("");

  const createConnection = useCreateConnection();
  const resolveCard = useResolvePassageCard();
  const isPending = resolveCard.isPending || createConnection.isPending;
  useDrawerBusy(isPending);

  // Cache-only read: the main view's card loads this page's metadata (it may
  // still be in flight, in which case this falls back to the bare URL).
  const queryClient = useQueryClient();
  const pageMetadata =
    props.metadata ??
    queryClient.getQueryData<UrlMetadata>(
      queryKeys.urlMetadata.byUrl(props.url),
    );

  const samePage =
    !!target &&
    // A passage can connect to its own page
    !target.passage &&
    normalizeUrl(target.url) === normalizeUrl(props.url);
  const canSubmit = !!target && !samePage;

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
      const pageEnd: ConnectionEndpoint = { type: "URL", value: props.url };
      const targetEnd: ConnectionEndpoint = target.passage
        ? {
            type: "CARD",
            value: await resolveCard.mutateAsync(target.passage),
          }
        : { type: "URL", value: target.url };
      await createConnection.mutateAsync({
        source: flipped ? targetEnd : pageEnd,
        target: flipped ? pageEnd : targetEnd,
        connectionType,
        note,
      });
      props.onCreated();
    } catch {
      // Surfaced via the mutations' error state.
    }
  }

  const currentPageRow = (
    <PageRow
      url={props.url}
      title={pageMetadata?.title}
      imageUrl={pageMetadata?.imageUrl}
      isCurrent={!props.metadata}
    />
  );

  const targetRow = (
    <TargetPicker
      label={flipped ? "From" : "To"}
      selected={target}
      onSelect={changeTarget}
    />
  );

  // Undefined for a scope-missing rejection — the reconnect notice at the top
  // of the UI owns it, so no inline error renders.
  const error = resolveCard.error ?? createConnection.error;
  const errorText = error ? describeError(error) : undefined;

  return (
    <Stack gap="sm" h="100%">
      {errorText && (
        <Alert color="red" variant="light">
          {errorText}
        </Alert>
      )}

      {/* Scrolls; the buttons below stay pinned to the bottom. */}
      <ScrollArea type="auto" style={{ flex: 1, minHeight: 0 }}>
        <Stack gap="sm">
          {/* Source → type/swap pill → target, like the web app's drawer. */}
          <Stack gap={0}>
            {flipped ? targetRow : currentPageRow}

            <Divider orientation="vertical" size="md" h={16} mx="auto" />

            <ConnectionTypeSelector
              value={connectionType}
              onChange={setConnectionType}
              onSwap={() => setFlipped((f) => !f)}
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

            {flipped ? currentPageRow : targetRow}
          </Stack>

          <NoteEditor
            value={note}
            onChange={setNote}
            placeholder={CONNECTION_TYPE_CONFIG[connectionType].notePlaceholder}
          />

          {samePage && (
            <Text fz="xs" c="red">
              Can't connect a page to itself.
            </Text>
          )}
        </Stack>
      </ScrollArea>

      <Group gap="xs" wrap="nowrap">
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
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
        >
          Create
        </Button>
      </Group>
    </Stack>
  );
}

import { Anchor, Button, Group, Skeleton, Stack, Text } from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import {
  passageQuote,
  type AnnotationConnection,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { isConnectionType } from "../../../../lib/connections";
import { useAnnotationConnections } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem/connectionTypeConfig";

function describeTarget(target: AnnotationConnection["target"]) {
  if (target.kind === "url") {
    return {
      title: target.metadata.title || domainFromUrl(target.url),
      href: target.url,
    };
  }
  return {
    title: `“${passageQuote(target.card) || "A passage"}”`,
    href: sembleAnnotationUrl(target.card.cid),
  };
}

type Direction = "forward" | "backward";

function ConnectionRow(props: {
  connection: AnnotationConnection;
  direction: Direction;
}) {
  const { type, target } = props.connection;
  const { title, href } = describeTarget(target);
  const config =
    type && isConnectionType(type) ? CONNECTION_TYPE_CONFIG[type] : undefined;
  const Icon = config?.icon;
  const isBackward = props.direction === "backward";
  const relationship = type && (
    <Group gap={4} wrap="nowrap" c="dimmed">
      {Icon && <Icon size={12} />}
      <Text fz="xs">
        {config?.label ?? type.toLowerCase().replace(/_/g, " ")}
        {isBackward && " this passage"}
      </Text>
    </Group>
  );

  return (
    <Stack gap={0}>
      {!isBackward && relationship}
      <Anchor
        href={href}
        target="_blank"
        rel="noreferrer"
        fz="sm"
        fw={500}
        c="bright"
        lineClamp={2}
      >
        {title}
      </Anchor>
      {isBackward && relationship}
    </Stack>
  );
}

function ConnectionList(props: {
  passage: AnnotationPassage;
  title: string;
  direction: Direction;
}) {
  const query = useAnnotationConnections(
    props.passage.url,
    passageQuote(props.passage),
    { direction: props.direction },
  );
  const connections = query.data?.pages.flatMap((page) => page.connections);
  if (connections?.length === 0) return null;

  return (
    <Stack gap="xs">
      <Text fz="sm" fw={600} c="bright">
        {props.title}
      </Text>
      {query.isPending && <Skeleton h={36} radius="md" />}
      {query.isError && !connections && (
        <Text fz="xs" c="dimmed">
          Couldn't load connections.
        </Text>
      )}
      {connections?.map((connection) => (
        <ConnectionRow
          key={connection.id}
          connection={connection}
          direction={props.direction}
        />
      ))}
      {query.hasNextPage && (
        <Button
          variant="light"
          color="gray"
          size="xs"
          w="fit-content"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show more
        </Button>
      )}
    </Stack>
  );
}

export function AnnotationConnections(props: { passage: AnnotationPassage }) {
  return (
    <>
      <ConnectionList
        passage={props.passage}
        title="Connects to"
        direction="forward"
      />
      <ConnectionList
        passage={props.passage}
        title="Connected from"
        direction="backward"
      />
    </>
  );
}

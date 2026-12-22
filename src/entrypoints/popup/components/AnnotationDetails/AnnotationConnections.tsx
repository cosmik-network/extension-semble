import { Anchor, Button, Skeleton, Stack, Text } from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import {
  passageQuote,
  type AnnotationConnection,
  type AnnotationPassage,
} from "../../../../lib/annotations";
import { useAnnotationConnections } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { ConnectionLabel } from "../ConnectionItem";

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

function ConnectionRow(props: { connection: AnnotationConnection }) {
  const { title, href } = describeTarget(props.connection.target);
  return (
    <Stack gap={4} align="flex-start">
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
      <ConnectionLabel type={props.connection.type} />
    </Stack>
  );
}

function ConnectionList(props: {
  passage: AnnotationPassage;
  title: string;
  direction: "forward" | "backward";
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
      {query.isPending && <Skeleton h={44} radius="md" />}
      {query.isError && !connections && (
        <Text fz="xs" c="dimmed">
          Couldn't load connections.
        </Text>
      )}
      {connections?.map((connection) => (
        <ConnectionRow key={connection.id} connection={connection} />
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

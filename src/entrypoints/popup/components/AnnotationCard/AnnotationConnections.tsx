import { Anchor, Group, Loader, Stack, Text } from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import type { AnnotationConnection } from "../../../../lib/annotations";
import { isConnectionType } from "../../../../lib/connections";
import { useAnnotationConnections } from "../../../../lib/queries";
import { sembleAnnotationUrl } from "../../../../lib/sembleWeb";
import { CONNECTION_TYPE_CONFIG } from "../ConnectionItem/connectionTypeConfig";

function describe(connection: AnnotationConnection) {
  const { target } = connection;
  if (target.kind === "url") {
    return {
      title: target.metadata.title || domainFromUrl(target.url),
      href: target.url,
    };
  }
  return {
    title: `“${target.card.selectors[0]?.exact ?? "A passage"}”`,
    href: sembleAnnotationUrl(target.card.cid),
  };
}

/**
 * Every connection on a passage: the type, then where it points. Fetched
 * when this mounts, which is when the card's list is expanded.
 */
export function AnnotationConnections(props: { url: string; quote: string }) {
  const query = useAnnotationConnections(props.url, props.quote);

  if (query.isPending) return <Loader size="xs" color="gray" />;
  if (query.isError) {
    return (
      <Text fz="xs" c="dimmed">
        Couldn't load connections.
      </Text>
    );
  }

  const connections = query.data.pages.flatMap((page) => page.connections);

  return (
    <Stack gap={4}>
      {connections.map((connection) => {
        const { title, href } = describe(connection);
        const type = connection.type;
        const config =
          type && isConnectionType(type)
            ? CONNECTION_TYPE_CONFIG[type]
            : undefined;
        const Icon = config?.icon;
        return (
          <Group key={connection.id} gap={6} wrap="nowrap" align="flex-start">
            {type && (
              <Text
                fz="xs"
                c="dimmed"
                style={{ flexShrink: 0, display: "flex", gap: 3 }}
              >
                {Icon && <Icon size={13} style={{ marginTop: 2 }} />}
                {config?.label ?? type.toLowerCase().replace(/_/g, " ")}
              </Text>
            )}
            <Anchor
              href={href}
              target="_blank"
              rel="noreferrer"
              fz="xs"
              c="bright"
              underline="hover"
              lineClamp={2}
            >
              {title}
            </Anchor>
          </Group>
        );
      })}
      {query.hasNextPage && (
        <Anchor
          component="button"
          type="button"
          fz="xs"
          fw={600}
          c="gray"
          ta="left"
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Loading…" : "Show more"}
        </Anchor>
      )}
    </Stack>
  );
}

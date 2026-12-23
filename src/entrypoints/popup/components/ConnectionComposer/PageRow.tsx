import { Badge, Card, CloseButton, Group, Stack, Text } from "@mantine/core";
import { domainFromUrl } from "../../../../lib/activeTab";
import { useUrlMetadata } from "../../../../lib/queries";
import { Loose } from "../PassageForms/PassageSource";
import { Thumbnail } from "../Thumbnail";

interface Props {
  url: string;
  title?: string;
  imageUrl?: string;
  /** Marks it as the page you're on. */
  isCurrent?: boolean;
  /** Offers a button taking it out of the slot. */
  onRemove?: () => void;
}

/** The search field's height, so picking a page doesn't shift the form. */
export const ROW_HEIGHT = "calc(2.625rem * var(--mantine-scale) + 5px)";

/** A page filling a connection slot: its image, title and domain. */
export function PageRow(props: Props) {
  return (
    <Card withBorder radius="lg" p="xs">
      <Group gap="xs" wrap="nowrap" mih={ROW_HEIGHT}>
        <Thumbnail src={props.imageUrl} size={45} />
        <Stack gap={0} flex={1} miw={0}>
          <Text fw={500} c="bright" fz="sm" lineClamp={1}>
            {props.title || props.url}
          </Text>
          <Group gap={4} wrap="nowrap">
            <Text c="gray" fz="xs" lineClamp={1}>
              {domainFromUrl(props.url)}
            </Text>
            {props.isCurrent && (
              <Badge
                size="xs"
                variant="light"
                color="gray"
                style={{ flexShrink: 0 }}
              >
                This page
              </Badge>
            )}
          </Group>
        </Stack>
        {props.onRemove && (
          <CloseButton
            radius="xl"
            aria-label="Remove link"
            onClick={props.onRemove}
          />
        )}
      </Group>
    </Card>
  );
}

function LoadedPageRow(props: Props) {
  const metadata = useUrlMetadata(props.url).data;
  return (
    <PageRow {...props} title={metadata.title} imageUrl={metadata.imageUrl} />
  );
}

/** A {@link PageRow} that looks up the title and image it isn't given. */
export function PickedPageRow(props: Props) {
  if (props.title) return <PageRow {...props} />;
  // The bare link until they load, or if they don't
  return (
    <Loose fallback={<PageRow {...props} />}>
      <LoadedPageRow {...props} />
    </Loose>
  );
}

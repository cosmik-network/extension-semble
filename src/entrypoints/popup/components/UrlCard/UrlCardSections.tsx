import { Text } from "@mantine/core";
import { useUrlMetadata, useUrlStats } from "../../../../lib/queries";
import { Thumbnail } from "../Thumbnail";
import { UrlStatsRow } from "../UrlStatsRow";

// The suspending pieces of UrlCard. Details and image read the same metadata
// query, so they suspend on (and resolve with) a single request.

/** Title and description. Suspends on the URL's metadata. */
export function UrlCardDetails(props: { url: string }) {
  const metadata = useUrlMetadata(props.url).data;
  return (
    <>
      <Text fw={600} size="sm" lineClamp={2}>
        {metadata.title || metadata.url}
      </Text>
      {metadata.description && (
        <Text c="gray" fz="xs" mt={4} lineClamp={1}>
          {metadata.description}
        </Text>
      )}
    </>
  );
}

/** Thumbnail, if the page has one. Suspends on the URL's metadata. */
export function UrlCardImage(props: { url: string }) {
  const metadata = useUrlMetadata(props.url).data;
  return <Thumbnail src={metadata.imageUrl} size={45} />;
}

/** Semble-wide counts. Suspends on the URL's stats; renders nothing if none. */
export function UrlCardStats(props: {
  url: string;
  onSavesClick: () => void;
  onCollectionsClick: () => void;
  onNotesClick: () => void;
  onAnnotationsClick: () => void;
  onConnectionsClick: () => void;
}) {
  const stats = useUrlStats(props.url).data;
  if (!stats) return null;
  return (
    <UrlStatsRow
      stats={stats}
      onSavesClick={props.onSavesClick}
      onCollectionsClick={props.onCollectionsClick}
      onNotesClick={props.onNotesClick}
      onAnnotationsClick={props.onAnnotationsClick}
      onConnectionsClick={props.onConnectionsClick}
    />
  );
}

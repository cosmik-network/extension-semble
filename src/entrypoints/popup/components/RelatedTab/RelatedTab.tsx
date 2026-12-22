import { useState } from "react";
import { Stack } from "@mantine/core";
import { LuFiles } from "react-icons/lu";
import type { UrlType } from "../../../../lib/library";
import { useSimilarUrls } from "../../../../lib/queries";
import { UrlTypeFilter } from "../UrlTypeFilter";
import { UrlResultList } from "../UrlResultList";

/**
 * Infinite list of URLs similar to the current page. Fetches lazily the first
 * time its tab becomes active (the query cache keeps the result), then loads
 * further pages as the list is scrolled. Results can be narrowed to a single
 * content type.
 */
export function RelatedTab(props: { url: string; active: boolean }) {
  const [urlType, setUrlType] = useState<UrlType | null>(null);

  const query = useSimilarUrls(props.url, {
    enabled: props.active,
    urlType: urlType ?? undefined,
  });

  return (
    <Stack gap="xs" h="100%">
      <UrlTypeFilter value={urlType} onChange={setUrlType} />
      <UrlResultList
        query={query}
        currentUrl={props.url}
        empty={
          urlType
            ? {
                icon: LuFiles,
                message: `Nothing related under “${urlType}”`,
                action: {
                  label: "Show all types",
                  onClick: () => setUrlType(null),
                },
              }
            : {
                icon: LuFiles,
                message: "No related pages yet",
                description:
                  "Pages on Semble that are similar to this one show up here.",
              }
        }
      />
    </Stack>
  );
}

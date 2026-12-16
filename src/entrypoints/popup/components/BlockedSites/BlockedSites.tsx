import {
  ActionIcon,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { Fragment, useState } from "react";
import { FiX } from "react-icons/fi";
import {
  blockedSitesStore,
  normalizeSite,
} from "../../../../lib/annotationSettings";
import { useStoredValue } from "../../../../lib/hooks";

const NO_SITES: string[] = [];

/** Sites where Semble stays out of the page entirely. */
export function BlockedSites() {
  const [sites, setSites] = useStoredValue(blockedSitesStore, NO_SITES);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const site = normalizeSite(value);
    if (!site) {
      setError(
        "Enter a site like example.com or a page like example.com/article",
      );
      return;
    }
    setSites((current) =>
      current.includes(site) ? current : [...current, site],
    );
    setValue("");
  };

  return (
    <Stack gap="md">
      <Text fz="sm" c="dimmed">
        Semble stays off these sites and their subdomains: no Annotate button,
        no annotating from the right-click menu and no saved badge on its icon.
        Add a path, like example.com/article, to turn it off on one page and
        everything below it.
      </Text>

      <form onSubmit={handleSubmit}>
        <Group gap="xs" align="flex-start" wrap="nowrap">
          <TextInput
            aria-label="Site or page to turn Semble off on"
            placeholder="example.com or example.com/article"
            radius="xl"
            value={value}
            error={error}
            onChange={(e) => {
              setValue(e.currentTarget.value);
              setError(undefined);
            }}
            style={{ flex: 1 }}
          />
          <Button type="submit">Add</Button>
        </Group>
      </form>

      {sites.length > 0 && (
        <Paper withBorder radius="lg">
          {sites.map((site, i) => (
            <Fragment key={site}>
              {i > 0 && <Divider />}
              <Group gap="xs" wrap="nowrap" pl="sm" pr="xs" py={6}>
                <Text fz="sm" truncate style={{ flex: 1 }} title={site}>
                  {site}
                </Text>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  radius="xl"
                  aria-label={`Remove ${site}`}
                  onClick={() =>
                    setSites((current) => current.filter((s) => s !== site))
                  }
                >
                  <FiX size={16} aria-hidden />
                </ActionIcon>
              </Group>
            </Fragment>
          ))}
        </Paper>
      )}
    </Stack>
  );
}

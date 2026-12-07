import { Anchor, Card, Center, Stack, Text, Title } from "@mantine/core";
import { useApiKey } from "../../lib/hooks";
import { KeyForm } from "../popup/components/AccountSettings";
import { useState } from "react";
import {
  SettingsView,
  type SettingsSection,
} from "../popup/components/SettingsView";

/** Extension settings page: view, set/replace, and clear the API key. */
function App() {
  const apiKey = useApiKey();
  const [section, setSection] = useState<SettingsSection | null>(null);

  return (
    <Center mih="100vh" p="md">
      <Card w={480} withBorder radius="lg" p="lg">
        {apiKey ? (
          <SettingsView
            section={section}
            onSectionChange={setSection}
            onCleared={() => setSection(null)}
            withBackButton
          />
        ) : (
          <Stack gap="md">
            <Title order={3}>Semble Settings</Title>
            <SetupView />
          </Stack>
        )}
      </Card>
    </Center>
  );
}

/** No key yet: explain where to get one and offer the entry form. */
function SetupView() {
  return (
    <Stack gap="sm">
      <Text size="sm" c="dimmed">
        Connect your Semble account by pasting an API key. You can create one
        at{" "}
        <Anchor
          href="https://semble.so/settings/api-keys"
          target="_blank"
          rel="noreferrer"
          size="sm"
        >
          semble.so/settings/api-keys
        </Anchor>
        .
      </Text>
      <KeyForm submitLabel="Save key" />
    </Stack>
  );
}

export default App;

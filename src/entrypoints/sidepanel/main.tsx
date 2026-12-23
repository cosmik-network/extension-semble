// First, so our own styles come after Mantine's and win in dev as in builds
import "@mantine/core/styles.css";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "../popup/App.tsx";
import { MantineProvider, v8CssVariablesResolver } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/hanken-grotesk";
import "../popup/App.css";
import { theme } from "../../styles/theme";
import { queryClient } from "../../lib/queryClient";
import { colorSchemeManager, initColorScheme } from "../../lib/colorScheme";
import { initApiKey } from "../../lib/semble";
import {
  announceAnnotationChanges,
  listenForAnnotationChanges,
} from "../../lib/annotationChanges";

// Same wrapper as the popup, but rendered into the side panel so the full UI can
// stay open alongside the page.
listenForAnnotationChanges(queryClient);
announceAnnotationChanges(queryClient);

void Promise.all([initApiKey(), initColorScheme()]).then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <MantineProvider
          theme={theme}
          defaultColorScheme="auto"
          colorSchemeManager={colorSchemeManager}
          cssVariablesResolver={v8CssVariablesResolver}
        >
          <App surface="sidepanel" />
        </MantineProvider>
      </QueryClientProvider>
    </React.StrictMode>,
  );
});

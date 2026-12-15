import babel from "@rolldown/plugin-babel";
import { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "wxt";
// No browser APIs in there: the config loads in Node
import { ANNOTATION_ORIGINS } from "./src/lib/annotationOrigins";

// See https://wxt.dev/api/config.html
// Local dev only: allow cross-origin fetches to a locally running API.
const DEV_HOST_PERMISSIONS =
  process.env.NODE_ENV === "development" ? ["http://localhost/*"] : [];

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
  vite: () => ({
    plugins: [babel({ presets: [reactCompilerPreset()] })],
  }),
  autoIcons: {
    baseIconPath: "assets/icon.svg",
  },
  hooks: {
    "build:manifestGenerated": (wxt, manifest) => {
      // Firefox doesn't fall back to the extension icons for the sidebar
      if (
        wxt.config.browser === "firefox" &&
        manifest.sidebar_action &&
        manifest.icons
      ) {
        manifest.sidebar_action.default_icon = manifest.icons;
      }
      // The annotation content script is registered at runtime, once its site
      // access is granted; WXT would list its matches as required (asked for
      // at install), so they move to the optional permissions
      const isAnnotationOrigin = (permission: unknown) =>
        typeof permission === "string" &&
        ANNOTATION_ORIGINS.includes(permission);
      // Both lists: for MV2, WXT folds host_permissions into permissions
      // after this hook
      manifest.host_permissions = manifest.host_permissions?.filter(
        (permission: string) => !isAnnotationOrigin(permission),
      );
      manifest.permissions = manifest.permissions?.filter(
        (permission: unknown) => !isAnnotationOrigin(permission),
      );
      if (manifest.manifest_version === 3) {
        manifest.optional_host_permissions = [
          ...(manifest.optional_host_permissions ?? []),
          ...ANNOTATION_ORIGINS,
        ];
      } else {
        // MV2 keeps hosts among the permissions
        manifest.optional_permissions = [
          ...(manifest.optional_permissions ?? []),
          ...ANNOTATION_ORIGINS,
        ];
      }
    },
  },
  manifest: {
    name: "Semble",
    description:
      "Save pages to your Semble library, organize them into collections, and create typed connections between them.",
    // scripting: the annotation content script is registered at runtime
    permissions: [
      "tabs",
      "storage",
      "contextMenus",
      "notifications",
      "scripting",
    ],
    host_permissions: ["https://api.semble.so/*", ...DEV_HOST_PERMISSIONS],
    browser_specific_settings: {
      gecko: {
        id: "semble@semble.so",
        data_collection_permissions: {
          required: ["none"],
        },
      },
    },
  },
});

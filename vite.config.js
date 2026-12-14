/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";

import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
const dirname =
  typeof __dirname !== "undefined"
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
// Where the site is served from. Builds default to "/prim7/" (the site lives in
// a prim7/ subfolder on the server); the dev server uses "/". Set BASE_PATH to
// override, e.g. BASE_PATH=/ for a site at the domain root. Files in public/ are
// referenced with asset() (src/utils/asset.js), which adds this base path.
const DEPLOY_BASE = "/prim7/";

// Puts every .vue file's <style> block in a cascade layer (order declared at
// the top of src/styles/base.css): views in "pages", everything else
// (components, App.vue) in "components". Done here rather than in each file so
// a new component can't forget it: unlayered CSS would beat every layer.
function vueStyleLayers() {
  return {
    name: "vue-style-layers",
    transform(code, id) {
      const [file, query = ""] = id.split("?");
      if (!file.endsWith(".vue") || !/(^|&)type=style(&|$)/.test(query)) return;
      if (!/\.css$/.test(query)) return; // lang="scss" etc. aren't used here
      if (/\/node_modules\//.test(file.replace(/\\/g, "/"))) return; // only our own SFCs, not dev tools'
      const layer = /\/src\/views\//.test(file.replace(/\\/g, "/"))
        ? "pages"
        : "components";
      return { code: `@layer ${layer} {\n${code}\n}\n`, map: null };
    },
  };
}

export default defineConfig(({ command, isPreview }) => ({
  base:
    process.env.BASE_PATH ||
    (command === "build" || isPreview ? DEPLOY_BASE : "/"),
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [
    vueDevTools(),
    vue({
      template: {
        transformAssetUrls: {
          tags: {},
        },
        compilerOptions: {
          whitespace: "preserve",
        },
      },
    }),
    vueStyleLayers(),
  ],
  devtools: {
    apply: "serve",
  },
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          // The plugin will run tests for the stories defined in your Storybook config
          // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
          storybookTest({
            configDir: path.join(dirname, ".storybook"),
          }),
        ],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [
              {
                browser: "chromium",
              },
            ],
          },
        },
      },
    ],
  },
}));

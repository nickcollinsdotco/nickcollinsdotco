import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import plumbing from "./src/integrations/plumbing.mjs";
import { canonicalHost } from "./src/integrations/site.mjs";

export default defineConfig({
  site: canonicalHost,
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  integrations: [mdx(), plumbing(), {
    name: "local-editor",
    hooks: {
      async "astro:config:setup"({ command, updateConfig }) {
        if (command !== "dev") return;
        const [{ default: react }, { default: keystatic }] = await Promise.all([
          import("@astrojs/react"),
          import("@keystatic/astro"),
        ]);
        updateConfig({ integrations: [react(), keystatic()] });
      },
    },
  }],
});

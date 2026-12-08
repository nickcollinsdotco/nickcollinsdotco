import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://www.nickcollins.co",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  integrations: [mdx(), {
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

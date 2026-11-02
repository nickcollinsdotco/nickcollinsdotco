import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Keep assets and shared links inside the existing site's /lab section.
  base: "/lab/",
  server: { fs: { deny: ["**/Inspo/**", "**/.git/**", "**/.env*"] } },
});

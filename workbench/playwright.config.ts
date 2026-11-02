import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4175/lab/",
    headless: true,
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: process.env.WORKBENCH_TEST_PRODUCTION
      ? "npm run preview -- --port 4175 --strictPort"
      : "npm run dev -- --port 4175 --strictPort",
    url: "http://127.0.0.1:4175/lab/",
    reuseExistingServer: !process.env.CI,
  },
});

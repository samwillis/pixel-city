import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  use: {
    baseURL: process.env.TEST_ORIGIN ?? "http://localhost:5173",
    channel: "chrome",
    viewport: { width: 1280, height: 800 },
  },
  webServer: process.env.TEST_ORIGIN
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:5173",
        reuseExistingServer: true,
      },
});

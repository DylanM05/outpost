import { availableParallelism } from "node:os";
import { defineConfig } from "@playwright/test";

const preview = process.env.OUTPOST_UI_URL;
const local = "http://127.0.0.1:4398";

export default defineConfig({
  testDir: "./e2e",
  workers: Math.min(4, Math.max(1, Math.floor(availableParallelism() / 2))),
  fullyParallel: true,
  forbidOnly: true,
  reporter: "list",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: preview ?? local,
    headless: true,
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: preview ? undefined : {
    command: "npm run preview -- --host 127.0.0.1 --port 4398 --strictPort",
    url: local,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "compact", use: { viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true } },
  ],
});

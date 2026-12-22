import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "flows.spec.ts",
  forbidOnly: true,
  workers: 2,
  retries: 0,
  reporter: "list",
  timeout: 32_000,
  expect: { timeout: 6_000 },
  use: {
    ignoreHTTPSErrors: true, // Only the isolated local server below is allowed.
    baseURL: "https://127.0.0.1:4184", locale: "he-IL", serviceWorkers: "block",
    screenshot: "off", trace: "off", video: "off", actionTimeout: 8_000,
  },
  projects: [
    {name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 } }},
    {name: "android", use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } }},
    {name: "iphone", use: { ...devices["iPhone 13"], viewport: { width: 375, height: 812 } }},
  ],
  webServer: {
    command: "node e2e/inscomp/preview.mjs",
    ignoreHTTPSErrors: true, // ephemeral loopback test certificate
    cwd: process.cwd(),
    url: "https://127.0.0.1:4184/inscomp/index.html",
    timeout: 45_000,
    reuseExistingServer: false,
  },
});

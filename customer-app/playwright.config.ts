import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

const windowsChrome = "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe";
const localLaunchOptions = process.platform === "win32" && existsSync(windowsChrome)
  ? { executablePath: windowsChrome }
  : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
    launchOptions: localLaunchOptions,
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npm run preview -- --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

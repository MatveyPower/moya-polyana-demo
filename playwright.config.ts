import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4189";
export default defineConfig({
  testDir: "e2e",
  forbidOnly: true,
  workers: 2,
  updateSnapshots: "none",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "ru-RU",
    timezoneId: "Asia/Yekaterinburg",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    deviceScaleFactor: 1,
  },
  webServer: {
    command:
      "npm run build && npm exec -- vite preview --host 127.0.0.1 --port 4189 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixels: 0,
      threshold: 0.15,
    },
  },
});

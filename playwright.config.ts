import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://fashion:fashion_dev_password@localhost:5434/fashion_store_e2e?schema=public";

/**
 * End-to-end tests run a production build against a separate, seeded database:
 *   pnpm test:e2e:prepare   (migrate + seed fashion_store_e2e)
 *   pnpm test:e2e
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Optional: use an installed Chromium instead of Playwright's download (e.g. PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium).
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
      PAYMENTS_MOCK_ENABLED: "true",
      // The mock provider is otherwise disabled in production builds.
      PAYMENTS_MOCK_ALLOW_IN_PRODUCTION: "true",
      // The seeded catalogue is the demonstration catalogue, visible only in demo mode.
      DEMO_MODE: "true",
    },
  },
});

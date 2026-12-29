import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./tests/db/test-database-url";

const port = 3190;
const chrome = devices["Desktop Chrome"];

/** The four widths every screen must work at. */
const screens = [
  { name: "phone-small", width: 320, height: 640, touch: true },
  { name: "phone", width: 390, height: 844, touch: true },
  { name: "tablet", width: 768, height: 1024, touch: true },
  { name: "desktop", width: 1440, height: 900, touch: false },
];

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: screens.map(({ name, width, height, touch }) => ({
    name,
    use: { ...chrome, viewport: { width, height }, hasTouch: touch },
  })),
  webServer: {
    // Do not add --hostname 127.0.0.1: the language rewrites then loop forever.
    command: `npm run build && npx tsx tests/e2e/prepare-database.ts && npx next start --port ${port}`,
    env: { DATABASE_URL: testDatabaseUrl() },
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});

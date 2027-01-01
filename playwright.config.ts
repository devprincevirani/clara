import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./tests/db/test-database-url";
import { signUpCode } from "./tests/e2e/staff-accounts";

const port = 3190;
const fakeAiPort = 3191;
const newSecret = () => randomBytes(32).toString("base64");
const chrome = devices["Desktop Chrome"];

/**
 * The test browser draws with the processor, which is very slow for screens
 * that move. On a Mac it can use the graphics chip, as a real browser does.
 */
const drawing =
  process.platform === "darwin"
    ? { args: ["--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist"] }
    : {};

/** The four widths every screen must work at. */
const screens = [
  { name: "phone-small", width: 320, height: 640, touch: true },
  { name: "phone", width: 390, height: 844, touch: true },
  { name: "tablet", width: 768, height: 1024, touch: true },
  { name: "desktop", width: 1440, height: 900, touch: false },
];

/** They change the settings of the whole app, so they wait for all other tests. */
const limitTests = "limits.spec.ts";
const promptTests = "prompt.spec.ts";
const lastTests = "no-ai.spec.ts";
const phone = { ...chrome, viewport: { width: 390, height: 844 }, hasTouch: true };

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  // Long tests came close to 30 seconds when all browsers work at once.
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${port}`,
    // Every step of a failed test, but no film: our screens always move, and
    // filming them made the computer so slow that other tests failed.
    trace: { mode: "retain-on-failure", screenshots: false },
    launchOptions: drawing,
  },
  projects: [
    ...screens.map(({ name, width, height, touch }) => ({
      name,
      testIgnore: [limitTests, promptTests, lastTests],
      use: { ...chrome, viewport: { width, height }, hasTouch: touch },
    })),
    {
      name: "limits",
      testMatch: limitTests,
      dependencies: screens.map(({ name }) => name),
      use: phone,
    },
    { name: "prompt", testMatch: promptTests, dependencies: ["limits"], use: phone },
    { name: "without-ai", testMatch: lastTests, dependencies: ["prompt"], use: phone },
  ],
  webServer: [
    {
      command: `npx tsx tests/e2e/fake-ai.ts ${fakeAiPort}`,
      url: `http://localhost:${fakeAiPort}`,
      reuseExistingServer: false,
    },
    {
      // Do not add --hostname 127.0.0.1: the language rewrites then loop forever.
      command: `npm run build && npx tsx tests/e2e/prepare-database.ts && npx next start --port ${port}`,
      env: {
        DATABASE_URL: testDatabaseUrl(),
        APP_URL: `http://localhost:${port}`,
        AUTH_SECRET: newSecret(),
        ENCRYPTION_KEY: newSecret(),
        SIGN_UP_CODE: signUpCode,
        OPENAI_BASE_URL: `http://localhost:${fakeAiPort}/v1`,
        // No test asks the websites of FSSAI, WHO and the others.
        SOURCES_BASE_URL: `http://localhost:${fakeAiPort}/sources`,
      },
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});

import { execFileSync } from "node:child_process";
import { testDatabaseUrl } from "./test-database-url";

/** Brings the test database up to date before the tests run. */
export default function setup() {
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: "pipe",
  });
}

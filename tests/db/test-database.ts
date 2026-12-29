import { existsSync } from "node:fs";
import { createPrismaClient, type Database } from "@/lib/prisma-client";

/** The tests empty this database, so its name must end with _test. */
export function testDatabaseUrl() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const url = process.env.TEST_DATABASE_URL;

  if (!url || !new URL(url).pathname.endsWith("_test")) {
    throw new Error("Set TEST_DATABASE_URL to a database ending with _test.");
  }
  return url;
}

export function connectToTestDatabase(): Database {
  return createPrismaClient(testDatabaseUrl());
}

import { createPrismaClient, type Database } from "@/lib/prisma-client";
import { testDatabaseUrl } from "./test-database-url";

export function connectToTestDatabase(): Database {
  return createPrismaClient(testDatabaseUrl());
}

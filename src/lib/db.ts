import "server-only";
import { env } from "./env";
import { createPrismaClient, type Database } from "./prisma-client";

const store = globalThis as typeof globalThis & { claraDb?: Database };

/** The one database connection of the app. */
export const db = store.claraDb ?? createPrismaClient(env.DATABASE_URL);

// While developing, files reload often. Keep one connection between reloads.
if (process.env.NODE_ENV !== "production") store.claraDb = db;

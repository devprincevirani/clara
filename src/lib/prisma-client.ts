import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";

/** Scripts and tests use this. App code imports "db" from lib/db.ts. */
export function createPrismaClient(connectionString: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export type Database = ReturnType<typeof createPrismaClient>;
/** The database inside db.$transaction(): all steps are saved, or none. */
export type Transaction = Prisma.TransactionClient;

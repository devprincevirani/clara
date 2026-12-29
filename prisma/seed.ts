import { importRecords } from "@/features/ingredients/import-records";
import { env } from "@/lib/env";
import { createPrismaClient } from "@/lib/prisma-client";
import { loadSeedRecords } from "./seed/load";

const db = createPrismaClient(env.DATABASE_URL);

try {
  const { added, skipped } = await importRecords(db, loadSeedRecords());
  console.log(`Ingredients added: ${added}. Already there: ${skipped}.`);
} finally {
  await db.$disconnect();
}

import { importRecords } from "@/features/ingredients/import-records";
import { env } from "@/lib/env";
import { createPrismaClient } from "@/lib/prisma-client";
import { loadSeedRecords } from "./seed/load";

const db = createPrismaClient(env.DATABASE_URL);

/** For the hosting: a record that staff removed must not come back with every deploy. */
const onlyIfEmpty = process.argv.includes("--only-if-empty");

try {
  if (onlyIfEmpty && (await db.ingredient.count()) > 0) {
    console.log("The database has ingredients already. Nothing added.");
  } else {
    const { added, skipped, taken } = await importRecords(db, loadSeedRecords());
    console.log(`Ingredients added: ${added}. Already there: ${skipped}.`);
    for (const { slug, value, by } of taken) {
      console.log(`Not added: ${slug}. "${value}" already belongs to "${by}".`);
    }
  }
} finally {
  await db.$disconnect();
}

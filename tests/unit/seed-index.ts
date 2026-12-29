import { recordAliases } from "@/features/ingredients/import-records";
import { buildIngredientIndex } from "@/features/ingredients/match";
import { loadSeedRecords } from "../../prisma/seed/load";

/** The starting records as an index, without a database. The slug is the id. */
export const seedIndex = buildIngredientIndex(
  loadSeedRecords().map((record) => ({
    id: record.slug,
    slug: record.slug,
    name: record.name,
    insNumber: record.insNumber ?? null,
    allergens: record.allergens,
    variantOfId: record.variantOf ?? null,
    aliases: recordAliases(record),
  })),
);

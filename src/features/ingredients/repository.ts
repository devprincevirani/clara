import type { Database } from "@/lib/prisma-client";
import { buildIngredientIndex } from "./match";

/** Loads what matching needs from every record. */
export async function loadIngredientIndex(db: Database) {
  const records = await db.ingredient.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      insNumber: true,
      allergens: true,
      variantOfId: true,
      aliases: { select: { alias: true, normalized: true } },
    },
  });
  return buildIngredientIndex(records);
}

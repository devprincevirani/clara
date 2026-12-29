import { afterAll, beforeAll, expect, it } from "vitest";
import { importRecords } from "@/features/ingredients/import-records";
import { matchLabel } from "@/features/ingredients/match";
import { loadIngredientIndex } from "@/features/ingredients/repository";
import { loadSeedRecords } from "../../prisma/seed/load";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();

beforeAll(async () => {
  await db.ingredient.deleteMany();
  await importRecords(db, loadSeedRecords());
});
afterAll(async () => {
  await db.$disconnect();
});

it("matches a label with the records in the database", async () => {
  const index = await loadIngredientIndex(db);
  const [item] = matchLabel("Emulsifier (Soya lecithin (INS 322))", index).items;

  expect(item!.parts).toHaveLength(1);
  expect(item!.parts[0]!.match).toMatchObject({
    status: "matched",
    ingredient: { slug: "soy-lecithin" },
  });
  expect(item!.parts[0]!.allergens).toEqual([{ group: "SOY", word: "soya" }]);
});

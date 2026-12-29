import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allItems } from "@/features/ingredients/build-result";
import { explainLabel } from "@/features/ingredients/explain-label";
import { importRecords } from "@/features/ingredients/import-records";
import { saveUnknownNames } from "@/features/ingredients/repository";
import { loadSeedRecords } from "../../prisma/seed/load";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();

beforeAll(async () => {
  await db.ingredient.deleteMany();
  await db.unknownIngredient.deleteMany();
  await importRecords(db, loadSeedRecords());
});
afterAll(async () => {
  await db.$disconnect();
});

const explain = async (text: string) => {
  const { result, unknown } = await explainLabel(db, text, "en");
  const names = (keys: string[]) =>
    keys.map((key) => {
      const item = allItems(result.items).find((item) => item.key === key);
      return result.details[item!.ingredientIds[0]!]!.displayName;
    });
  return { result, unknown, names };
};

describe("explainLabel", () => {
  it("builds the full result of a label", async () => {
    const { result, names } = await explain(
      "Refined wheat flour (maida) (60%), Sugar, Choco chips (Sugar, Dextrose), " +
        "Milk solids, Emulsifier (Soya lecithin (INS 322)), " +
        "Flavour enhancer (INS 621), Raising agent (INS 503(ii)), Wheat bran. " +
        "Contains wheat, milk. May contain nuts, milk.",
    );

    expect(result.ingredientCount).toBe(9);
    expect(names(result.addedSugars)).toEqual(["Sugar", "Dextrose (glucose)"]);
    expect(result.addedSugars).toEqual(["1", "2.1"]);
    expect(names(result.additives)).toEqual([
      "Soy lecithin",
      "Monosodium glutamate (MSG)",
    ]);
    expect(result.items[4]!.parts[0]).toMatchObject({
      labelClass: "emulsifier",
      allergens: ["SOY"],
    });
    expect(names(result.cautions)).toEqual([
      "Dextrose (glucose)",
      "Monosodium glutamate (MSG)",
    ]);
    expect(result.allergens).toEqual({
      present: [
        {
          group: "GLUTEN_CEREAL",
          foundIn: ["Refined wheat flour", "Wheat bran"],
          declaredOnLabel: true,
        },
        { group: "MILK", foundIn: ["Milk solids"], declaredOnLabel: true },
        { group: "SOY", foundIn: ["Soya lecithin"], declaredOnLabel: false },
      ],
      possible: ["NUT"],
    });
    expect(result.unknown).toEqual(["6.0", "7"]);
  });

  it("gives every matched ingredient at least one source", async () => {
    const { result } = await explain("Sugar, INS 330, Atta");
    const records = Object.values(result.details);
    expect(records).toHaveLength(3);
    for (const record of records) {
      expect(record.sources.length).toBeGreaterThan(0);
      expect(record.status).toBe("UNVERIFIED");
    }
  });

  it("lists what the user should check", async () => {
    const { result } = await explain("Citrc acid, Tartrazine (INS 211), Salt");
    expect(result.toCheck).toEqual(["0", "1"]);
    // Not certain, so they do not count as additives.
    expect(result.additives).toEqual([]);
  });

  it("treats a class without an ingredient as unknown", async () => {
    const { result } = await explain("Salt, Emulsifier");
    expect(result.unknown).toEqual(["1"]);
    expect(result.items[1]!.labelClass).toBe("emulsifier");
  });
});

describe("unknown names", () => {
  it("counts a name again instead of adding it twice", async () => {
    const { unknown } = await explain("Palm oil, PALM OIL, Vanillin, Sugar");
    await saveUnknownNames(db, unknown);
    await saveUnknownNames(db, unknown);

    const rows = await db.unknownIngredient.findMany({
      orderBy: { normalized: "asc" },
    });
    expect(rows.map((row) => [row.normalized, row.timesSeen])).toEqual([
      ["palm oil", 2],
      ["vanillin", 2],
    ]);
  });

  it("does not store text that is not an ingredient", async () => {
    const { unknown } = await explain(
      `me@example.com, 9876543210, https://example.com, ${"x".repeat(81)}, 12`,
    );
    expect(unknown).toEqual([]);
  });
});

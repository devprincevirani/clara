import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { importRecords } from "@/features/ingredients/import-records";
import { loadSeedRecords } from "../../prisma/seed/load";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
const records = loadSeedRecords();

beforeEach(async () => {
  await db.ingredient.deleteMany();
});
afterAll(async () => {
  await db.$disconnect();
});

describe("importRecords", () => {
  it("adds every record with its text, names and sources", async () => {
    const result = await importRecords(db, records);
    expect(result).toEqual({ added: records.length, skipped: 0, taken: [] });

    const lecithin = await db.ingredient.findUniqueOrThrow({
      where: { slug: "soy-lecithin" },
      include: { texts: true, aliases: true, sources: true },
    });
    expect(lecithin.allergens).toEqual(["SOY"]);
    expect(lecithin.texts).toHaveLength(1);
    expect(lecithin.sources).toHaveLength(2);
    expect(lecithin.aliases.map((alias) => alias.normalized)).toContain(
      "soya lecithin",
    );
  });

  it("marks every new record as not checked", async () => {
    await importRecords(db, records);
    expect(await db.ingredient.count({ where: { status: "VERIFIED" } })).toBe(0);
  });

  it("never changes a record that is already there", async () => {
    await importRecords(db, records);
    await db.ingredient.update({
      where: { slug: "sugar" },
      data: {
        name: "Edited by a person",
        status: "VERIFIED",
        verifiedAt: new Date(),
      },
    });

    const result = await importRecords(db, records);
    expect(result).toEqual({ added: 0, skipped: records.length, taken: [] });

    const sugar = await db.ingredient.findUniqueOrThrow({
      where: { slug: "sugar" },
    });
    expect(sugar).toMatchObject({
      name: "Edited by a person",
      status: "VERIFIED",
    });
  });

  it("leaves out a record whose name staff have already used", async () => {
    const [sugar] = records.filter(({ slug }) => slug === "sugar");
    await importRecords(db, [{ ...sugar!, slug: "written-by-staff" }]);

    const result = await importRecords(db, records);
    expect(result).toEqual({
      added: records.length - 1,
      skipped: 0,
      taken: [{ slug: "sugar", value: "Sugar", by: "Sugar" }],
    });
    expect(await db.ingredient.count({ where: { slug: "sugar" } })).toBe(0);
  });

  it("adds nothing when one record is wrong", async () => {
    const clash = { ...records[1]!, slug: "copy", aliases: [] };
    await expect(importRecords(db, [...records, clash])).rejects.toThrow();
    expect(await db.ingredient.count()).toBe(0);
  });
});

describe("database rules", () => {
  it("refuses a verified record without a date", async () => {
    await importRecords(db, records.slice(0, 1));
    await expect(
      db.ingredient.updateMany({ data: { status: "VERIFIED" } }),
    ).rejects.toThrow(/Ingredient_verified_has_date/);
  });

  it("removes texts, names and sources together with the ingredient", async () => {
    await importRecords(db, records.slice(0, 1));
    await db.ingredient.deleteMany();
    expect(await db.ingredientText.count()).toBe(0);
    expect(await db.ingredientAlias.count()).toBe(0);
    expect(await db.ingredientSource.count()).toBe(0);
  });
});

import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { explainLabel } from "@/features/ingredients/explain-label";
import { importRecords } from "@/features/ingredients/import-records";
import type { IngredientRecord } from "@/features/ingredients/record";
import {
  checkRecord,
  listDocuments,
  listRecords,
  loadRecord,
  removeRecord,
  saveRecord,
  toRecord,
  uncheckRecord,
} from "@/features/ingredients/records/repository";
import {
  addName,
  ignoreWord,
  listUnknown,
  removeName,
  restoreWord,
} from "@/features/ingredients/records/unknown";
import { saveUnknownNames } from "@/features/ingredients/repository";
import { loadSeedRecords } from "../../prisma/seed/load";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
const records = loadSeedRecords();
const staff = { id: "", name: "Asha the reviewer" };

beforeEach(async () => {
  await db.ingredient.deleteMany();
  await db.unknownIngredient.deleteMany();
  await db.user.deleteMany();
  await importRecords(db, records);
  const user = await db.user.create({
    data: { name: staff.name, email: "asha@clara.example", role: "REVIEWER" },
  });
  staff.id = user.id;
});
afterAll(() => db.$disconnect());

const load = async (slug: string) => (await loadRecord(db, slug))!;
const check = async (slug: string) =>
  checkRecord(db, { slug, version: (await load(slug)).version, staffId: staff.id });

/** Changes a stored record as the form does. */
async function change(slug: string, changes: Partial<IngredientRecord>, version?: string) {
  const stored = await load(slug);
  return saveRecord(db, { ...toRecord(stored), ...changes }, version ?? stored.version);
}

const palmOil: IngredientRecord = {
  slug: "palm-oil",
  name: "Palm oil",
  kind: "FOOD",
  functionalClasses: [],
  isAddedSugar: false,
  allergens: [],
  aliases: ["Palm oil", "Palmolein"],
  texts: {
    en: {
      displayName: "Palm oil",
      explanation: "An oil from the fruit of the oil palm.",
      purpose: null,
      caution: null,
    },
  },
  sources: records.find(({ slug }) => slug === "sugar")!.sources,
};

async function word(sample: string) {
  await saveUnknownNames(db, [{ sample, normalized: sample.toLowerCase() }]);
  return db.unknownIngredient.findUniqueOrThrow({
    where: { normalized: sample.toLowerCase() },
  });
}
const waiting = async () => (await listUnknown(db)).map(({ sample }) => sample).sort();

describe("checking a record", () => {
  it("saves who checked it and when", async () => {
    expect(await check("sugar")).toBe("checked");
    const sugar = await load("sugar");
    expect(sugar).toMatchObject({ status: "VERIFIED", verifiedBy: staff.name });
    expect(Date.now() - Date.parse(sugar.verifiedAt!)).toBeLessThan(10_000);
  });

  it("refuses a record without a source", async () => {
    await db.ingredientSource.deleteMany({ where: { ingredient: { slug: "sugar" } } });
    expect(await check("sugar")).toBe("no-source");
    expect((await load("sugar")).status).toBe("UNVERIFIED");
  });

  it("refuses the check when somebody changed the text meanwhile", async () => {
    const { version } = await load("sugar");
    await change("sugar", { aliases: ["Sucrose"] });
    expect(await checkRecord(db, { slug: "sugar", version, staffId: staff.id })).toBe("changed");
    expect((await load("sugar")).status).toBe("UNVERIFIED");
  });

  it("never checks a text that is being changed at the same moment", async () => {
    for (let round = 0; round < 10; round++) {
      const { version } = await load("salt");
      const [checked, saved] = await Promise.all([
        checkRecord(db, { slug: "salt", version, staffId: staff.id }),
        change("salt", { aliases: [`Salt ${round}`] }, version),
      ]);
      // Whoever comes second is refused.
      expect([checked === "checked", saved.status === "saved"]).toContain(false);
      const salt = await load("salt");
      expect(salt.status === "VERIFIED").toBe(checked === "checked");
      await uncheckRecord(db, "salt");
    }
  });

  it("answers for a record that is gone", async () => {
    const { version } = await load("sugar");
    await removeRecord(db, "sugar");
    expect(await checkRecord(db, { slug: "sugar", version, staffId: staff.id })).toBe("missing");
  });

  it("can be taken back", async () => {
    await check("sugar");
    await uncheckRecord(db, "sugar");
    expect(await load("sugar")).toMatchObject({
      status: "UNVERIFIED",
      verifiedAt: null,
      verifiedBy: null,
    });
  });

  it("stays when the person leaves the team, without the name", async () => {
    await check("sugar");
    await db.user.deleteMany();
    expect(await load("sugar")).toMatchObject({ status: "VERIFIED", verifiedBy: null });
  });

  it("tells shoppers the date and never the person", async () => {
    await check("sugar");
    const { result } = await explainLabel(db, "Sugar, Salt", "en");
    const text = JSON.stringify(result);
    expect(text).toContain('"status":"VERIFIED"');
    expect(text).not.toContain(staff.name);
    expect(text).not.toContain(staff.id);
  });
});

describe("changing a record", () => {
  it("makes it not checked again", async () => {
    await check("sugar");
    const text = { ...toRecord(await load("sugar")).texts.en!, caution: "It is an added sugar." };
    expect(await change("sugar", { texts: { en: text } })).toMatchObject({ changed: true });
    expect(await load("sugar")).toMatchObject({
      status: "UNVERIFIED",
      verifiedBy: null,
      caution: "It is an added sugar.",
    });
  });

  it("keeps the check when nothing was changed", async () => {
    await check("sugar");
    expect(await change("sugar", {})).toEqual({ status: "saved", slug: "sugar", changed: false });
    expect((await load("sugar")).status).toBe("VERIFIED");
  });

  it("changes nothing in any starting record when it is opened and saved", async () => {
    for (const { slug } of records) {
      expect(await change(slug, {})).toMatchObject({ status: "saved", changed: false });
    }
  });

  it("refuses to write over the change of somebody else", async () => {
    const { version } = await load("sugar");
    await change("sugar", { aliases: ["First"] });
    expect(await change("sugar", { aliases: ["Second"] }, version)).toEqual({ status: "changed" });
    expect((await load("sugar")).names).toEqual(["Sugar", "First"]);
  });

  it("keeps the link to the general record", async () => {
    await change("soy-lecithin", { aliases: ["Soya lecithin", "Soy lecithins"] });
    expect((await load("soy-lecithin")).variantOf).toEqual({ slug: "lecithin", name: "Lecithin" });
    await change("lecithin", { variantOf: "lecithin", aliases: ["INS 322"] });
    expect((await load("lecithin")).variantOf).toBeNull();
  });
});

describe("one name belongs to one record", () => {
  it("refuses a name of another record, in any spelling", async () => {
    expect(await saveRecord(db, { ...palmOil, aliases: ["SUCROSE"] }, null)).toEqual({
      status: "taken",
      what: "name",
      value: "SUCROSE",
      by: "Sugar",
    });
    expect(await change("salt", { aliases: ["Maida"] })).toMatchObject({ by: "Refined wheat flour" });
    expect((await load("salt")).names).toContain("Iodised salt");
  });

  it("refuses a number of another record, also when it is written as a name", async () => {
    const additive = { ...palmOil, kind: "ADDITIVE", functionalClasses: ["colour"] } as const;
    const twice = { ...additive, functionalClasses: ["colour" as const] };
    for (const same of [{ insNumber: "211" }, { aliases: ["E 211"] }]) {
      expect(await saveRecord(db, { ...twice, ...same }, null)).toMatchObject({
        what: "number",
        value: "211",
        by: "Sodium benzoate",
      });
    }
    expect(await db.ingredient.count()).toBe(records.length);
  });

  it("adds only one of two records that are saved at the same moment", async () => {
    const answers = await Promise.all(
      [1, 2, 3].map((number) => saveRecord(db, { ...palmOil, slug: `palm-${number}` }, null)),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual(["saved", "taken", "taken"]);
    expect(await db.ingredient.count()).toBe(records.length + 1);
  });

  it("gives a second record with the same address name another one", async () => {
    await saveRecord(db, palmOil, null);
    const second = { ...palmOil, name: "Palm oil (red)", aliases: [] };
    expect(await saveRecord(db, second, null)).toMatchObject({ slug: "palm-oil-2" });
  });
});

describe("words Clara did not know", () => {
  it("are done when a new record knows them, and shoppers get it at once", async () => {
    await word("Palm oil");
    await word("Palmolein");
    await word("Vanillin");
    await saveRecord(db, palmOil, null);

    expect(await waiting()).toEqual(["Vanillin"]);
    const { result } = await explainLabel(db, "Palmolein", "en");
    expect(result.items[0]).toMatchObject({ status: "matched" });
    expect(Object.values(result.details)[0]).toMatchObject({ status: "UNVERIFIED" });
  });

  it("come back when that record is removed", async () => {
    await word("Palm oil");
    await saveRecord(db, palmOil, null);
    expect(await waiting()).toEqual([]);
    await removeRecord(db, "palm-oil");
    expect(await waiting()).toEqual(["Palm oil"]);
  });

  it("can become another name, and the record has to be checked again", async () => {
    await check("sugar");
    const { id } = await word("Crystal sugar");
    expect(await addName(db, { slug: "sugar", wordId: id })).toEqual({ status: "added" });
    expect(await waiting()).toEqual([]);
    expect(await load("sugar")).toMatchObject({ status: "UNVERIFIED" });
    expect((await load("sugar")).names).toContain("Crystal sugar");

    await removeName(db, { slug: "sugar", wordId: id });
    expect(await waiting()).toEqual(["Crystal sugar"]);
    expect((await load("sugar")).names).not.toContain("Crystal sugar");
  });

  it("are not given to a record twice", async () => {
    const { id } = await word("Crystal sugar");
    await addName(db, { slug: "sugar", wordId: id });
    expect(await addName(db, { slug: "salt", wordId: id })).toEqual({ status: "missing" });
    expect(await addName(db, { slug: "sugar", wordId: randomUUID() })).toEqual({
      status: "missing",
    });
  });

  it("stay away when a person says they are no ingredient, until it is taken back", async () => {
    const { id } = await word("see ingredients in bold");
    expect(await ignoreWord(db, id)).toBe(true);
    expect(await waiting()).toEqual([]);

    // A shopper sends it again, and a new record is written.
    await word("see ingredients in bold");
    await saveRecord(db, palmOil, null);
    expect(await waiting()).toEqual([]);

    await restoreWord(db, id);
    expect(await waiting()).toEqual(["see ingredients in bold"]);
  });

  it("cannot be called no ingredient after somebody else has answered them", async () => {
    const { id } = await word("Crystal sugar");
    await addName(db, { slug: "sugar", wordId: id });
    expect(await ignoreWord(db, id)).toBe(false);
    expect((await load("sugar")).names).toContain("Crystal sugar");
  });

  it("stay answered when many people answer at the same moment", async () => {
    // Letters only, because a number could be read as an additive.
    const names = [..."abcdefghijkl"].map((letter) => `Testleaf ${letter.repeat(5)}`);
    // Everybody gives a word to another record, so nobody waits for the others.
    const answers: { slug: string; wordId: string }[] = [];
    for (const [index, name] of names.entries()) {
      answers.push({ slug: records[index]!.slug, wordId: (await word(name)).id });
    }
    for (let round = 0; round < 5; round++) {
      await Promise.all(answers.map((answer) => addName(db, answer)));
      expect(await waiting()).toEqual([]);
      await Promise.all(answers.map((answer) => removeName(db, answer)));
      expect(await waiting()).toEqual(names);
    }
  });

  it("are listed with the most seen one first", async () => {
    await word("Vanillin");
    await word("Rice bran");
    await word("Rice bran");
    expect((await listUnknown(db)).map(({ sample, timesSeen }) => [sample, timesSeen])).toEqual([
      ["Rice bran", 2],
      ["Vanillin", 1],
    ]);
  });
});

it("lists records by name, and documents by how often they are used", async () => {
  const names = (await listRecords(db)).map(({ displayName }) => displayName);
  expect(names).toHaveLength(records.length);
  expect(names[0]).toBe("Acesulfame potassium");

  const documents = await listDocuments(db);
  expect(documents.map(({ publisher }) => publisher)).toEqual([
    "FSSAI",
    "Codex Alimentarius (FAO and WHO)",
    "JECFA (FAO and WHO)",
  ]);
});

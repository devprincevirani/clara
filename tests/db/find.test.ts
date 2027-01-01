import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { explainLabel } from "@/features/ingredients/explain-label";
import { claimSearches, endSearch, loadLookups } from "@/features/ingredients/find/queue";
import { joinKnown, saveFound } from "@/features/ingredients/find/save-found";
import type { FoundRecord } from "@/features/ingredients/find/write-record";
import { importRecords } from "@/features/ingredients/import-records";
import {
  checkRecord,
  loadRecord,
  removeRecord,
  saveRecord,
  toRecord,
} from "@/features/ingredients/records/repository";
import { ignoreWord } from "@/features/ingredients/records/unknown";
import { saveUnknownNames } from "@/features/ingredients/repository";
import { countSearch, countSearchOf } from "@/features/scan/photo-limit";
import { loadSeedRecords } from "../../prisma/seed/load";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
const staff = { id: "" };
const now = new Date("2027-01-10T10:00:00Z");
const after = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
const days = (count: number) => count * 24 * 60;

beforeEach(async () => {
  await db.ingredient.deleteMany();
  await db.unknownIngredient.deleteMany();
  await db.attemptCount.deleteMany();
  await db.appSettings.deleteMany();
  await db.user.deleteMany();
  await importRecords(db, loadSeedRecords());
  const user = await db.user.create({
    data: { name: "Asha", email: "asha@clara.example", role: "REVIEWER" },
  });
  staff.id = user.id;
});
afterAll(() => db.$disconnect());

const word = (sample: string, numbers: string[] = []) => ({
  sample,
  normalized: sample.toLowerCase(),
  numbers,
});
const always = async () => true;
const note = (...names: string[]) => saveUnknownNames(db, names.map((name) => word(name)));
const claim = async (names: string[], time = now, mayStart = always) =>
  (await claimSearches(db, names.map((name) => word(name)), mayStart, time)).map(({ sample }) => sample);

const source = {
  publisher: "MedlinePlus",
  title: "Health topics",
  url: "https://medlineplus.gov/caffeine.html",
  section: "Caffeine",
};
const fact = (kind: "WHAT" | "AVOID" | "EFFECT" | "LIMIT", text: string, who: string | null = null) => ({
  kind,
  text,
  who,
  mgPerKg: null,
  quote: `Quote: ${text}`,
  source,
});
const caffeine: FoundRecord = {
  displayName: "Caffeine",
  name: "Caffeine",
  aliases: ["Caffeine", "1,3,7-Trimethylxanthine"],
  kind: "FOOD",
  insNumber: null,
  functionalClasses: [],
  isAddedSugar: false,
  allergens: [],
  facts: [
    fact("WHAT", "A bitter substance."),
    fact("AVOID", "It is not recommended for them.", "children"),
    fact("EFFECT", "Too much of it can cause trouble sleeping."),
    fact("LIMIT", "Most people can have up to 400 mg a day."),
  ],
  lookedIn: ["fssai", "medlineplus"],
};
async function found(sample = "Caffeine", record = caffeine) {
  await note(sample);
  return saveFound(db, word(sample), record);
}
const explain = async (text: string) => (await explainLabel(db, text, "en")).result;

describe("who may search", () => {
  it("gives a name to one of two shoppers at the same moment", async () => {
    await note("Caffeine");
    const claims = await Promise.all([claim(["Caffeine"]), claim(["Caffeine"]), claim(["Caffeine"])]);
    expect(claims.flat()).toEqual(["Caffeine"]);
  });

  it("waits 30 days after it has found nothing", async () => {
    await note("Barn eggs");
    await claim(["Barn eggs"]);
    await endSearch(db, "barn eggs", "nothing", now);
    expect(await claim(["Barn eggs"], after(days(29)))).toEqual([]);
    expect(await claim(["Barn eggs"], after(days(30)))).toEqual(["Barn eggs"]);
  });

  it.each([
    ["nothingYet", days(1)],
    ["failed", 60],
    ["busy", 2],
    ["notStarted", 0],
  ] as const)("after %s it waits %i minutes", async (end, minutes) => {
    await note("Caffeine");
    await claim(["Caffeine"]);
    await endSearch(db, "caffeine", end, now);
    if (minutes > 0) expect(await claim(["Caffeine"], after(minutes - 1))).toEqual([]);
    expect(await claim(["Caffeine"], after(minutes))).toEqual(["Caffeine"]);
  });

  it("takes a search over that stopped in the middle", async () => {
    await note("Caffeine");
    await claim(["Caffeine"]);
    expect(await claim(["Caffeine"], after(1))).toEqual([]);
    expect(await claim(["Caffeine"], after(2))).toEqual(["Caffeine"]);
  });

  it("starts at most 10 for one list, and stops when a shopper has had enough", async () => {
    const names = Array.from({ length: 14 }, (_, place) => `Leaf ${String.fromCharCode(97 + place)}`);
    await note(...names);
    const mayStart = vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false);
    expect(await claim(names, now, mayStart)).toEqual(["Leaf a"]);
    expect(await claim(names)).toHaveLength(10);
  });

  it("looks up no sentence, address or word that the team has put aside", async () => {
    const long = "This is a long sentence that somebody typed";
    await note(long, "See clara.example/x?y=1", "Batch");
    const { id } = await db.unknownIngredient.findFirstOrThrow({ where: { sample: "Batch" } });
    await ignoreWord(db, id);
    expect(await claim([long, "See clara.example/x?y=1", "Batch"])).toEqual([]);
  });

  it("counts the searches of an address and of a day", async () => {
    const ask = () => countSearchOf(db, "secret", "10.0.0.1", now);
    for (let count = 0; count < 40; count++) expect(await ask()).toBe(true);
    expect(await ask()).toBe(false);
    expect(await countSearchOf(db, "secret", "10.0.0.2", now)).toBe(true);

    await db.appSettings.create({ data: { id: 1, photosPerVisitor: 5, photosPerDay: 5, searchesPerDay: 2 } });
    expect([await countSearch(db, now), await countSearch(db, now), await countSearch(db, now)]).toEqual([true, true, false]);
    expect(await countSearch(db, after(days(1)))).toBe(true);
  });

  it("tells the result what is being looked up, and what was", async () => {
    await note("Caffeine", "Barn eggs");
    await claim(["Caffeine", "Barn eggs"], new Date());
    await endSearch(db, "barn eggs", "nothing");
    const result = await explain("Caffeine, Barn eggs, Sugar");
    expect(result.items.map(({ status, searched }) => [status, searched])).toEqual([
      ["looking", false],
      ["unknown", true],
      ["matched", false],
    ]);
    expect(result.looking).toEqual(["0"]);
    expect(result.unknown).toEqual(["1"]);
    const lookups = await loadLookups(db, [word("Caffeine")], after(days(40)));
    expect(lookups.looking.size).toBe(0);
  });
});

describe("what AI found", () => {
  it("is in the database for the next shopper, marked and with its source", async () => {
    expect(await found()).toBe("saved");
    const result = await explain("CAFFEINE, Sugar");
    const [id] = result.items[0]!.ingredientIds;
    expect(result.details[id!]).toMatchObject({
      foundByAi: true,
      status: "UNVERIFIED",
      lookedIn: ["FSSAI", "MedlinePlus"],
      facts: caffeine.facts.map(({ text, who, quote }) => ({ text, who, quote, source: { url: source.url } })),
    });
    // Four facts of one page share one source.
    expect(await db.ingredientSource.count({ where: { ingredientId: id! } })).toBe(1);
    expect(await db.unknownIngredient.count({ where: { status: "NEW" } })).toBe(0);
  });

  it("gives a record of AI the other name of a label", async () => {
    await found();
    await note("Trimethylxanthine");
    const official = { aliases: ["Trimethylxanthine", "Caffeine"], insNumber: null };
    expect(await joinKnown(db, word("Trimethylxanthine"), official)).toBe("known");
    expect((await explain("Trimethylxanthine")).items[0]!.status).toBe("matched");
    expect(await db.ingredient.count({ where: { foundByAi: true } })).toBe(1);
  });

  it("never changes a record of a person", async () => {
    await note("Cane crystals");
    const before = await loadRecord(db, "sugar");
    const official = { aliases: ["Cane crystals", "Sugar"], insNumber: null };
    expect(await joinKnown(db, word("Cane crystals"), official)).toBe("taken");
    expect(await saveFound(db, word("Cane crystals"), { ...caffeine, aliases: ["Cane crystals", "Sugar"] })).toBe("taken");
    expect(await loadRecord(db, "sugar")).toEqual(before);
  });

  it("is not saved when a person has answered the word in the meantime", async () => {
    await note("Caffeine");
    const { id } = await db.unknownIngredient.findFirstOrThrow();
    await ignoreWord(db, id);
    expect(await saveFound(db, word("Caffeine"), caffeine)).toBe("taken");
    expect(await db.ingredient.count({ where: { foundByAi: true } })).toBe(0);
  });

  it("is saved once when two searches end together", async () => {
    await note("Caffeine");
    const ends = await Promise.all([
      saveFound(db, word("Caffeine"), caffeine),
      saveFound(db, word("Caffeine"), caffeine),
    ]);
    expect(ends.filter((end) => end === "saved")).toHaveLength(1);
    expect(await db.ingredient.count({ where: { foundByAi: true } })).toBe(1);
  });

  it("loses the mark when a person has checked it", async () => {
    await found();
    const { version } = (await loadRecord(db, "caffeine"))!;
    await checkRecord(db, { slug: "caffeine", version, staffId: staff.id });
    const result = await explain("Caffeine");
    expect(result.details[result.items[0]!.ingredientIds[0]!]).toMatchObject({
      foundByAi: false,
      status: "VERIFIED",
    });
  });

  it("keeps its warnings when a person changes another text", async () => {
    await found();
    const stored = (await loadRecord(db, "caffeine"))!;
    const record = toRecord(stored);
    record.texts.en!.explanation = "A bitter substance in coffee.";
    await saveRecord(db, record, stored.version);
    const { facts } = (await loadRecord(db, "caffeine"))!;
    expect(facts.map(({ kind, text }) => [kind, text])).toEqual([
      ["WHAT", "A bitter substance in coffee."],
      ["AVOID", "It is not recommended for them."],
      ["EFFECT", "Too much of it can cause trouble sleeping."],
      ["LIMIT", "Most people can have up to 400 mg a day."],
    ]);
    expect(facts.slice(1).every(({ source }) => source?.url === "https://medlineplus.gov/caffeine.html")).toBe(true);
  });

  it("does not come back by itself after a person has removed it", async () => {
    await note("Caffeine");
    await claim(["Caffeine"], new Date());
    await saveFound(db, word("Caffeine"), caffeine);
    await endSearch(db, "caffeine", "found");
    await removeRecord(db, "caffeine");
    await note("Caffeine");
    expect(await claim(["Caffeine"], after(days(400)))).toEqual([]);
  });
});

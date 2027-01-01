import { afterAll, beforeEach, expect, it, vi } from "vitest";
import * as ai from "@/features/ai/repository";
import { importRecords } from "@/features/ingredients/import-records";
import { saveUnknownNames } from "@/features/ingredients/repository";
import { loadOverview, loadPhotoReaders } from "@/features/staff/overview";
import { createVault } from "@/lib/vault";
import { loadSeedRecords } from "../../prisma/seed/load";
import { resetPrompts } from "./reset-prompts";
import { connectToTestDatabase } from "./test-database";

// The real package only stops the browser from loading a server file.
vi.mock("server-only", () => ({}));

const db = connectToTestDatabase();
const records = loadSeedRecords();

beforeEach(async () => {
  await db.ingredient.deleteMany();
  await db.unknownIngredient.deleteMany();
  await db.aiPlatform.deleteMany();
  await importRecords(db, records);
});
afterAll(async () => {
  await db.$disconnect();
});

const check = (slug: string) =>
  db.ingredient.update({
    where: { slug },
    data: { status: "VERIFIED", verifiedAt: new Date("2026-12-30T10:00:00Z") },
  });

it("counts the records and the ones that a person has checked", async () => {
  expect(await loadOverview(db, "en")).toMatchObject({
    total: records.length,
    checked: 0,
    unknown: { count: 0, words: [] },
  });

  await check("sugar");
  const overview = await loadOverview(db, "en");
  expect(overview).toMatchObject({ total: records.length, checked: 1 });
  expect(
    overview.records.filter(({ status }) => status === "VERIFIED"),
  ).toMatchObject([
    { slug: "sugar", displayName: "Sugar", verifiedAt: "2026-12-30T10:00:00.000Z" },
  ]);
});

it("names the first record that nobody has checked, in the order of the names", async () => {
  expect((await loadOverview(db, "en")).next).toMatchObject({ slug: "acesulfame-potassium" });
  await check("acesulfame-potassium");
  expect((await loadOverview(db, "en")).next).toMatchObject({ slug: "aspartame" });

  await db.ingredient.updateMany({
    data: { status: "VERIFIED", verifiedAt: new Date() },
  });
  const all = await loadOverview(db, "en");
  expect(all).toMatchObject({ total: records.length, checked: records.length, next: null });
});

it("has every record once, with its name and its sources", async () => {
  const { records: shown } = await loadOverview(db, "en");
  expect(shown.map(({ slug }) => slug).sort()).toEqual(
    records.map(({ slug }) => slug).sort(),
  );
  for (const record of shown) expect(record.sources.length).toBeGreaterThan(0);
  expect(shown[0]!.displayName).toBe("Acesulfame potassium");
});

it("counts the words Clara did not know, the most seen one first", async () => {
  const name = (sample: string) => ({ normalized: sample.toLowerCase(), sample });
  await saveUnknownNames(db, [name("Vanillin"), name("Palm oil"), name("Rice bran")]);
  await saveUnknownNames(db, [name("Palm oil")]);
  // Somebody has already added this one, so it is known now.
  await db.unknownIngredient.update({
    where: { normalized: "rice bran" },
    data: { status: "ADDED", timesSeen: 9 },
  });

  const { unknown } = await loadOverview(db, "en");
  expect(unknown).toEqual({
    count: 2,
    words: [
      { id: expect.any(String), word: "Palm oil", times: 2 },
      { id: expect.any(String), word: "Vanillin", times: 1 },
    ],
  });
});

it("counts all unknown words, also the ones that are not shown", async () => {
  const names = Array.from({ length: 12 }, (_, place) => `Word ${place}`);
  await saveUnknownNames(
    db,
    names.map((sample) => ({ normalized: sample.toLowerCase(), sample })),
  );
  const { unknown } = await loadOverview(db, "en");
  expect(unknown.count).toBe(12);
  expect(unknown.words).toHaveLength(3);
});

it("names the models that read photos, the main one first, and never a key", async () => {
  expect(await loadPhotoReaders(db)).toEqual([]);

  const vault = createVault(Buffer.alloc(32, 7).toString("base64"));
  const platformId = await ai.addPlatform(db, vault, {
    name: "Gemini",
    kind: "GOOGLE",
    baseUrl: null,
    key: "AIza-pretend-key-1234",
  });
  const prompt = await resetPrompts(db);
  for (const name of ["first", "second"]) {
    const { id } = await ai.addModel(db, platformId, name);
    await ai.saveTest(db, id, { passed: true, ms: 1, inputTokens: 1, outputTokens: 1 }, prompt.id);
    await ai.startUsing(db, "READ_LABEL", id);
  }
  expect(await loadPhotoReaders(db)).toEqual([
    { model: "first", platform: "Gemini", testFailed: false },
    { model: "second", platform: "Gemini", testFailed: false },
  ]);
});

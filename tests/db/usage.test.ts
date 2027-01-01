import { afterAll, beforeEach, expect, it } from "vitest";
import * as ai from "@/features/ai/repository";
import { loadUsage, savePrice, saveReadings, usageDays } from "@/features/ai/usage";
import { createVault } from "@/lib/vault";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
const vault = createVault(Buffer.alloc(32, 1).toString("base64"));
const clean = async () => {
  await db.photoReading.deleteMany();
  await db.aiPlatform.deleteMany();
};
beforeEach(clean);
afterAll(async () => {
  await clean();
  await db.$disconnect();
});

const reading = {
  platform: "Google Gemini",
  modelId: "gemini-3.5-flash-lite",
  attempt: 1,
  result: "READ" as const,
  ms: 1000,
  inputTokens: 1000,
  outputTokens: 100,
  cost: 0.5,
};

async function addModel(name: string, modelId: string) {
  const platform = await ai.addPlatform(db, vault, {
    name,
    kind: "GOOGLE",
    baseUrl: null,
    key: "pretend-key",
  });
  const { id } = await ai.addModel(db, platform, modelId);
  return id;
}

it("adds up photos, failures, time and cost", async () => {
  await addModel(reading.platform, reading.modelId);
  await saveReadings(db, [
    reading,
    { ...reading, result: "NO_LIST", ms: 3000 },
    // The main model failed, and a backup without a price read the photo.
    { ...reading, result: "FAILED", ms: 9000, inputTokens: null, outputTokens: null, cost: null },
    { ...reading, platform: "Gone", modelId: "removed", attempt: 2, cost: null },
  ]);

  const { days, models } = await loadUsage(db);
  expect(days).toHaveLength(usageDays);
  expect(days.at(-1)).toMatchObject({ photos: 3, cost: 1 });
  expect(days.at(-2)).toMatchObject({ photos: 0, cost: 0 });
  expect(models).toEqual([
    expect.objectContaining({
      modelId: reading.modelId,
      calls: 3,
      failed: 1,
      ms: 2000,
      cost: 1,
      unpriced: 0,
      price: expect.objectContaining({ input: 0.3, output: 2.5 }),
    }),
    expect.objectContaining({ id: null, modelId: "removed", calls: 1, unpriced: 1 }),
  ]);
});

it("counts a photo on the day it has in India", async () => {
  await db.photoReading.createMany({
    data: [
      { ...reading, createdAt: new Date("2027-01-01T18:29:00Z") },
      { ...reading, createdAt: new Date("2027-01-01T18:30:00Z") },
      { ...reading, createdAt: new Date("2026-11-01T12:00:00Z") },
    ],
  });
  const { days } = await loadUsage(db, new Date("2027-01-02T12:00:00Z"));
  expect(days.slice(-2)).toMatchObject([
    { day: "2027-01-01", photos: 1 },
    { day: "2027-01-02", photos: 1 },
  ]);
  expect(days.reduce((total, { photos }) => total + photos, 0)).toBe(2);
});

it("uses the price of the admin before our own", async () => {
  const id = await addModel(reading.platform, reading.modelId);
  await saveReadings(db, [reading]);
  expect((await loadUsage(db)).models[0]?.official).toMatchObject({ input: 0.3 });
  await savePrice(db, id, { input: 0, output: 0 });
  expect((await loadUsage(db)).models[0]).toMatchObject({
    price: { input: 0, output: 0 },
    official: null,
  });
});

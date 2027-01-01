import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { replaceKey } from "@/features/ai/replace-key";
import * as repository from "@/features/ai/repository";
import { loadPrompt } from "@/features/ai/prompt-in-use";
import type { TestResult } from "@/features/ai/test-model";
import { isUniqueError } from "@/lib/prisma-errors";
import { createVault } from "@/lib/vault";
import { resetPrompts } from "./reset-prompts";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
beforeEach(async () => {
  await db.aiPlatform.deleteMany();
  await resetPrompts(db);
});
afterAll(() => db.$disconnect());

const vault = createVault(randomBytes(32).toString("base64"));
const key = "AIza-pretend-key-1234";
const newKey = "AIza-another-key-9876";

const passed: TestResult = { passed: true, ms: 900, inputTokens: 1200, outputTokens: 60 };
const failed: TestResult = {
  passed: false,
  problem: "key",
  detail: null,
  ms: 100,
  inputTokens: null,
  outputTokens: null,
};

const addPlatform = (name = "Gemini") =>
  repository.addPlatform(db, vault, { name, kind: "GOOGLE", baseUrl: null, key });

async function addTestedModel(platformId: string, name: string, result = passed) {
  const { id } = await repository.addModel(db, platformId, name);
  await repository.saveTest(db, id, result, (await loadPrompt(db)).id);
  return id;
}

const routeNames = async () =>
  (await repository.listRoute(db, "READ_LABEL")).map(({ model }) => model.modelId);

describe("platforms", () => {
  it("locks the key in the database and unlocks it only to connect", async () => {
    const id = await addPlatform();
    const stored = JSON.stringify(await db.aiPlatform.findFirst());
    expect(stored).not.toContain(key);
    expect(await repository.loadConnection(db, vault, id)).toEqual({
      kind: "GOOGLE",
      baseUrl: null,
      key,
    });
  });

  it("shows the screens the last 4 characters and nothing more", async () => {
    const id = await addPlatform();
    const views = [await repository.findPlatform(db, id), await repository.listPlatforms(db)];
    expect(JSON.stringify(views)).toContain('"keyLast4":"1234"');
    expect(JSON.stringify(views)).not.toMatch(/encryptedKey|v1\.|AIza/);
  });

  it("allows a name only once", async () => {
    await addPlatform();
    expect(isUniqueError(await addPlatform().catch((error) => error))).toBe(true);
  });

  it("removes the models and their jobs with the platform", async () => {
    const id = await addPlatform();
    await repository.startUsing(db, "READ_LABEL", await addTestedModel(id, "one"));
    await repository.removePlatform(db, id);
    expect(await db.aiModel.count()).toBe(0);
    expect(await db.aiRoute.count()).toBe(0);
  });
});

describe("models in use", () => {
  it("refuses a model that failed or was never tested", async () => {
    const platformId = await addPlatform();
    const broken = await addTestedModel(platformId, "broken", failed);
    const { id: untested } = await repository.addModel(db, platformId, "untested");
    expect(await repository.startUsing(db, "READ_LABEL", broken)).toBe(false);
    expect(await repository.startUsing(db, "READ_LABEL", untested)).toBe(false);
    expect(await routeNames()).toEqual([]);
  });

  it("starts the first model that works by itself, and only that one", async () => {
    const platformId = await addPlatform();
    const start = async (name: string, result?: typeof failed) =>
      repository.startUsingFirst(
        db,
        "READ_LABEL",
        await addTestedModel(platformId, name, result),
      );
    expect(await start("broken", failed)).toBe(false);
    expect(await start("one")).toBe(true);
    expect(await start("two")).toBe(false);
    expect(await routeNames()).toEqual(["one"]);
  });

  it("keeps the main model first and changes the order on request", async () => {
    const platformId = await addPlatform();
    const ids: string[] = [];
    for (const name of ["one", "two", "three"]) {
      const id = await addTestedModel(platformId, name);
      await repository.startUsing(db, "READ_LABEL", id);
      ids.push(id);
    }
    expect(await routeNames()).toEqual(["one", "two", "three"]);

    await repository.makeMain(db, "READ_LABEL", ids[2]!);
    expect(await routeNames()).toEqual(["three", "one", "two"]);

    await repository.stopUsing(db, "READ_LABEL", ids[0]!);
    expect(await routeNames()).toEqual(["three", "two"]);

    // Switching a model on twice changes nothing.
    await repository.startUsing(db, "READ_LABEL", ids[2]!);
    expect(await routeNames()).toEqual(["three", "two"]);
  });
});

describe("a new key", () => {
  async function setUp() {
    const platformId = await addPlatform();
    const used = await addTestedModel(platformId, "used");
    const spare = await addTestedModel(platformId, "spare");
    await repository.startUsing(db, "READ_LABEL", used);
    const savedKey = async () =>
      (await repository.loadConnection(db, vault, platformId))?.key;
    return { platformId, used, spare, savedKey };
  }

  it("replaces the old one when the models in use work with it", async () => {
    const { platformId, spare, savedKey } = await setUp();
    const runTest = vi.fn(async () => passed);

    expect(await replaceKey(db, vault, platformId, newKey, runTest)).toBeNull();

    expect(runTest.mock.calls).toEqual([
      [{ kind: "GOOGLE", baseUrl: null, key: newKey }, "used", (await loadPrompt(db)).text],
    ]);
    expect(await savedKey()).toBe(newKey);
    expect((await repository.findPlatform(db, platformId))?.keyLast4).toBe("9876");
    // The other model was not tested with this key, so it has to be.
    expect(await db.aiModel.findUnique({ where: { id: spare } })).toMatchObject({
      testPassed: null,
      testedAt: null,
    });
    expect(await routeNames()).toEqual(["used"]);
  });

  it("is not saved when a model in use fails with it", async () => {
    const { platformId, used, savedKey } = await setUp();
    const failure = await replaceKey(db, vault, platformId, newKey, async () => failed);
    expect(failure).toMatchObject({ modelId: "used", problem: "key" });
    expect(await savedKey()).toBe(key);
    expect((await db.aiModel.findUnique({ where: { id: used } }))?.testPassed).toBe(true);
  });
});

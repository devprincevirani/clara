import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { testPrompt } from "@/features/ai/change-prompt";
import { loadPrompt } from "@/features/ai/prompt-in-use";
import { listPrompts, loadOwnPrompt, startPrompt } from "@/features/ai/prompt-repository";
import { replaceKey, type RunTest } from "@/features/ai/replace-key";
import * as repository from "@/features/ai/repository";
import type { TestResult } from "@/features/ai/test-model";
import { createVault } from "@/lib/vault";
import { resetPrompts } from "./reset-prompts";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
afterAll(async () => {
  // A prompt counts for the whole app, so the other files would get it too.
  await resetPrompts(db);
  await db.$disconnect();
});

const vault = createVault(randomBytes(32).toString("base64"));
const readings = [{ printed: "Milk", read: "Milk" }];
const passed: TestResult = { passed: true, ms: 9, inputTokens: 1, outputTokens: 1, readings };
const failed: TestResult = { ...passed, passed: false, problem: "misread", detail: "Milk" };
const works: RunTest = async () => passed;

/** The prompt that every database has from the start. */
let first: { id: string; text: string };
let asha: string;
let ben: string;
let platformId: string;
let main: string;
let spare: string;

beforeEach(async () => {
  await db.aiPlatform.deleteMany();
  first = await resetPrompts(db);
  await db.photoReading.deleteMany();
  await db.user.deleteMany();
  const add = async (name: string) =>
    (await db.user.create({ data: { name, email: `${name}@clara.example`, role: "ADMIN" } })).id;
  asha = await add("Asha");
  ben = await add("Ben");
  platformId = await repository.addPlatform(db, vault, {
    name: "Pretend",
    kind: "GOOGLE",
    baseUrl: null,
    key: "pretend-key-1234",
  });
  [main, spare] = [await addModel("main"), await addModel("spare")];
  await repository.startUsing(db, "READ_LABEL", main);
});

/** A model that passed with the prompt in use. */
async function addModel(name: string) {
  const { id } = await repository.addModel(db, platformId, name);
  await repository.saveTest(db, id, passed, (await loadPrompt(db)).id);
  return id;
}

async function pass(text: string, staffId = asha, runTest = works) {
  const answer = await testPrompt(db, vault, text, staffId, runTest);
  if (answer.status !== "passed") throw new Error("Expected a test that passed.");
  return answer.id;
}
const seen = async () => (await listPrompts(db))[0]!.id;
const begin = async (id: string, staffId = asha) =>
  startPrompt(db, { id, seen: await seen(), staffId });
const give = async (text: string, staffId = asha) => begin(await pass(text, staffId), staffId);
const inUse = async () => (await loadPrompt(db)).text;
const testPassed = async (id: string) =>
  (await db.aiModel.findUniqueOrThrow({ where: { id } })).testPassed;

describe("the prompt in use", () => {
  it("comes from the database, also before anybody has changed it", async () => {
    expect(first.text).toMatch(/^You copy text from photos of food packs\.[^]+adverts\.$/);
    expect(await loadPrompt(db)).toEqual(first);
    expect(await listPrompts(db)).toMatchObject([{ id: first.id, isOwn: true, since: null }]);

    await db.aiPrompt.update({ where: { id: first.id }, data: { text: "Changed in the table." } });
    try {
      expect(await inUse()).toBe("Changed in the table.");
    } finally {
      await db.aiPrompt.update({ where: { id: first.id }, data: { text: first.text } });
    }
  });

  it("is the one that somebody saved last", async () => {

    expect(await give("Copy the list.")).toBe("used");
    expect(await inUse()).toBe("Copy the list.");
    expect(await give("Copy it in capitals.", ben)).toBe("used");
    expect(await inUse()).toBe("Copy it in capitals.");
    expect(await listPrompts(db)).toMatchObject([
      { text: "Copy it in capitals.", by: "Ben", isOwn: false },
      { text: "Copy the list.", by: "Asha", isOwn: false },
      { text: first.text, by: null, isOwn: true, since: null },
    ]);
  });

  it("stays when the person who wrote it leaves the team", async () => {
    await give("Copy the list.");
    await db.user.delete({ where: { id: asha } });
    expect(await listPrompts(db)).toMatchObject([{ text: "Copy the list.", by: null }, {}]);
  });

  it("can be the first one again", async () => {
    await give("Copy the list.");
    expect(await loadOwnPrompt(db)).toBe(first.text);
    await give(first.text);
    expect((await listPrompts(db))[0]).toMatchObject({ isOwn: true, by: "Asha" });
  });
});

describe("a new text", () => {
  it("is read by every model in use, and changes nothing by itself", async () => {
    await repository.startUsing(db, "READ_LABEL", spare);
    const runTest = vi.fn(works);
    expect(await testPrompt(db, vault, "Copy.", asha, runTest)).toMatchObject({
      status: "passed",
      readings,
    });
    expect(runTest.mock.calls.map(([, model, text]) => [model, text])).toEqual([
      ["main", "Copy."],
      ["spare", "Copy."],
    ]);
    expect(await inUse()).toBe(first.text);
    expect(await listPrompts(db)).toHaveLength(1);
  });

  it("cannot be used when one model fails with it", async () => {
    await repository.startUsing(db, "READ_LABEL", spare);
    const answer = await testPrompt(db, vault, "Leave out milk.", asha, async (_, model) =>
      model === "spare" ? failed : passed,
    );
    expect(answer).toEqual({ status: "failed", model: "spare", problem: "misread", readings });
    // There is no id, so there is nothing that a request could start.
    expect(await db.aiPrompt.count({ where: { task: "READ_LABEL" } })).toBe(1);
    expect(await testPassed(main)).toBe(true);
  });

  it("needs a model in use", async () => {
    await repository.stopUsing(db, "READ_LABEL", main);
    expect(await testPrompt(db, vault, "Copy.", asha, works)).toEqual({ status: "changed" });
  });

  it("needs a new test when a model was switched on after the test", async () => {
    const id = await pass("Copy.");
    await repository.startUsing(db, "READ_LABEL", spare);
    expect(await begin(id)).toBe("testFirst");
    expect(await inUse()).toBe(first.text);
  });

  it("needs a new test when the key was changed after the test", async () => {
    const id = await pass("Copy.");
    expect(await replaceKey(db, vault, platformId, "another-key-9876", works)).toBeNull();
    expect(await begin(id)).toBe("testFirst");
  });

  it("makes models that are not in use pass again", async () => {
    await give("Copy.");
    expect(await testPassed(main)).toBe(true);
    expect(await testPassed(spare)).toBeNull();
    expect(await repository.startUsing(db, "READ_LABEL", spare)).toBe(false);
  });

  it("leaves only the last test of each person", async () => {
    await pass("One.");
    const two = await pass("Two.");
    const other = await pass("Other.", ben);
    const rows = await db.aiPrompt.findMany({ where: { startedAt: null }, select: { id: true } });
    expect(rows.map(({ id }) => id).sort()).toEqual([two, other].sort());
  });
});

describe("at the same moment", () => {
  it("only the first of two admins saves, and the second one hears about it", async () => {
    const before = await seen();
    const ids = [await pass("From Asha.", asha), await pass("From Ben.", ben)];
    const answers = await Promise.all(
      ids.map((id, place) =>
        startPrompt(db, { id, seen: before, staffId: place === 0 ? asha : ben }),
      ),
    );
    expect(answers.toSorted()).toEqual(["changed", "used"]);
    expect(await inUse()).toBe(answers[0] === "used" ? "From Asha." : "From Ben.");
  });

  it("a model never starts beside a prompt that it has not passed", async () => {
    const id = await pass("Copy.");
    const [answer, isOn] = await Promise.all([
      begin(id),
      repository.startUsing(db, "READ_LABEL", spare),
    ]);
    // Whoever came first wins. Both together would be wrong.
    expect([answer, isOn]).toEqual(answer === "used" ? ["used", false] : ["testFirst", true]);
  });

  it("a test with the old prompt does not count any more", async () => {
    const { id: old } = await loadPrompt(db);
    await give("Copy.");
    await repository.saveTest(db, spare, passed, old);
    expect(await testPassed(spare)).toBeNull();
  });

  it("a new key is not saved when the prompt changes during its test", async () => {
    const id = await pass("Copy.");
    const failure = await replaceKey(db, vault, platformId, "another-key-9876", async () => {
      await begin(id);
      return passed;
    });
    expect(failure).toMatchObject({ problem: "changed" });
    expect((await repository.findPlatform(db, platformId))?.keyLast4).toBe("1234");
  });
});

describe("going back", () => {
  it("works at once, and the models keep the tests they had", async () => {
    await give("Copy.");
    const own = (await listPrompts(db))[1]!;
    expect(await begin(own.id)).toBe("used");
    expect(await inUse()).toBe(first.text);
    expect(await testPassed(main)).toBe(true);
    // It passed with this text before, so it can be used again.
    expect(await testPassed(spare)).toBe(true);

    // And forward again, also without a test.
    const copy = (await listPrompts(db))[1]!;
    expect(await begin(copy.id)).toBe("used");
    expect(await inUse()).toBe("Copy.");
    expect((await listPrompts(db)).map(({ isOwn }) => isOwn)).toEqual([false, true, false, true]);
  });

  it("needs a test when another model reads the photos now", async () => {
    await give("Copy.");
    const later = await addModel("later");
    await repository.startUsing(db, "READ_LABEL", later);
    expect(await begin((await listPrompts(db))[1]!.id)).toBe("testFirst");
    expect(await inUse()).toBe("Copy.");
  });
});

describe("how well the AI reads", () => {
  it("counts the photos of each prompt", async () => {
    const photo = (result: "READ" | "UNREADABLE" | "NO_LIST" | "FAILED") =>
      db.photoReading.create({
        data: { attempt: 1, result, ms: 1, platform: "Pretend", modelId: "main" },
      });
    await photo("READ");
    await photo("UNREADABLE");
    await photo("FAILED");
    await give("Copy.");
    await photo("READ");
    await photo("NO_LIST");
    await photo("READ");
    expect((await listPrompts(db)).map(({ photos }) => photos)).toEqual([
      { all: 3, unread: 1 },
      { all: 2, unread: 1 },
    ]);
  });
});

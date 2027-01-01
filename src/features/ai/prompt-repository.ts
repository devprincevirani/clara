import type { Database, Transaction } from "@/lib/prisma-client";
import { loadPrompt, startedFor } from "./prompt-in-use";
import { noTest } from "./repository";
import { lockAiSettings } from "./settings-lock";
import type { TestResult } from "./test-model";

const task = "READ_LABEL";
const started = startedFor(task);

/** Most prompts that the screen shows. */
const shown = 20;

/** A prompt that is in use, or was. */
export type PromptVersion = {
  id: string;
  text: string;
  /** The text that Clara had from the start. */
  isOwn: boolean;
  /** Null: since the beginning. */
  since: Date | null;
  /** Null when that person has left the team. */
  by: string | null;
  /** What happened with the photos of shoppers in that time. */
  photos: { all: number; unread: number };
};

/**
 * Photos without an answer for the shopper, because the AI could not read them
 * or saw no list. A platform that is down says nothing about the prompt.
 */
async function countPhotos(db: Database, from: Date | null, to: Date | null) {
  const results = await db.photoReading.groupBy({
    by: ["result"],
    where: {
      createdAt: { gte: from ?? undefined, lt: to ?? undefined },
      result: { in: ["READ", "UNREADABLE", "NO_LIST"] },
    },
    _count: true,
  });
  const all = results.reduce((sum, { _count }) => sum + _count, 0);
  const read = results.find(({ result }) => result === "READ")?._count ?? 0;
  return { all, unread: all - read };
}

/** The text that Clara had from the start. */
export async function loadOwnPrompt(db: Database) {
  const { text } = await db.aiPrompt.findFirstOrThrow({
    where: started.where,
    orderBy: { startedAt: "asc" },
    select: { text: true },
  });
  return text;
}

/** Every prompt that shoppers got, the one in use first. */
export async function listPrompts(db: Database): Promise<PromptVersion[]> {
  const [own, rows] = await Promise.all([
    loadOwnPrompt(db),
    db.aiPrompt.findMany({
      where: started.where,
      orderBy: [...started.orderBy],
      take: shown,
      select: {
        id: true,
        text: true,
        startedAt: true,
        createdBy: { select: { name: true } },
      },
    }),
  ]);
  return Promise.all(
    rows.map(async ({ id, text, startedAt, createdBy }, place) => ({
      id,
      text,
      isOwn: text === own,
      since: startedAt && startedAt.getTime() > 0 ? startedAt : null,
      by: createdBy?.name ?? null,
      photos: await countPhotos(db, startedAt, rows[place - 1]?.startedAt ?? null),
    })),
  );
}

type Passed = { modelId: string; result: TestResult };

/** Keeps a prompt that passed the test. Shoppers do not get it yet. */
export async function savePassed(db: Database, text: string, staffId: string, tests: Passed[]) {
  const testedAt = new Date();
  return db.$transaction(async (tx) => {
    await lockAiSettings(tx);
    // What this person tested before and never used.
    await tx.aiPrompt.deleteMany({ where: { task, startedAt: null, createdById: staffId } });
    const { id } = await tx.aiPrompt.create({
      data: {
        task,
        text,
        createdById: staffId,
        tests: {
          create: tests.map(({ modelId, result }) => ({
            modelId,
            testedAt,
            testedTrick: true,
            testMs: result.ms,
            inputTokens: result.inputTokens,
            outputTokens: result.outputTokens,
          })),
        },
      },
    });
    return id;
  });
}

/** Moves the tests of the models to the prompt that stops now. */
async function keepTests(tx: Transaction, promptId: string) {
  const passed = await tx.aiModel.findMany({
    where: { testPassed: true, testedAt: { not: null } },
  });
  await tx.aiPromptTest.deleteMany({ where: { promptId } });
  await tx.aiPromptTest.createMany({
    data: passed.map((model) => ({
      promptId,
      modelId: model.id,
      testedAt: model.testedAt!,
      testedTrick: model.testedTrick,
      testMs: model.testMs,
      inputTokens: model.inputTokens,
      outputTokens: model.outputTokens,
    })),
  });
}

type Start = {
  id: string;
  /** The prompt that was in use on the screen of this person. */
  seen: string;
  staffId: string;
};

/**
 * "testFirst": a model is in use that never passed with this prompt.
 * "changed": somebody else has changed the prompt, and this person has not seen it.
 */
export type StartAnswer = "used" | "testFirst" | "changed";

/** Gives a prompt to shoppers, a new one or an earlier one. */
export async function startPrompt(
  db: Database,
  { id, seen, staffId }: Start,
): Promise<StartAnswer> {
  return db.$transaction(async (tx) => {
    await lockAiSettings(tx);
    const inUse = await loadPrompt(tx);
    const next = await tx.aiPrompt.findUnique({ where: { id }, include: { tests: true } });
    if (inUse.id !== seen) return "changed";
    if (!next) return "testFirst";
    if (next.id === inUse.id) return "used";

    const used = await tx.aiRoute.findMany({ where: { task }, select: { modelId: true } });
    const passed = new Set(next.tests.map(({ modelId }) => modelId));
    if (!used.every(({ modelId }) => passed.has(modelId))) return "testFirst";

    await keepTests(tx, inUse.id);
    const startedAt = new Date();
    if (next.startedAt) {
      // Its first time stays in the list as it was.
      await tx.aiPrompt.create({
        data: { task, text: next.text, startedAt, createdById: staffId },
      });
    } else {
      await tx.aiPrompt.update({ where: { id }, data: { startedAt } });
    }
    // The others were tested with the prompt from before.
    await tx.aiModel.updateMany({ data: noTest });
    for (const { modelId, testedAt, testedTrick, testMs, inputTokens, outputTokens } of next.tests) {
      await tx.aiModel.update({
        where: { id: modelId },
        data: { testedAt, testedTrick, testMs, inputTokens, outputTokens, testPassed: true },
      });
    }
    return "used";
  });
}

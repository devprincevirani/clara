import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { AiPlatformKind, AiTask } from "@/generated/prisma/enums";
import type { Database } from "@/lib/prisma-client";
import type { Vault } from "@/lib/vault";
import type { Connection } from "./connection";
import { loadPrompt } from "./prompt-in-use";
import { lockAiSettings } from "./settings-lock";
import type { TestResult } from "./test-model";

/** What the screens may see. The locked key is left out on purpose. */
const platformFields = {
  id: true,
  name: true,
  kind: true,
  baseUrl: true,
  keyLast4: true,
  billingOn: true,
  models: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      modelId: true,
      testedAt: true,
      testPassed: true,
      testedTrick: true,
      testProblem: true,
      testDetail: true,
      testMs: true,
      inputTokens: true,
      outputTokens: true,
      routes: { select: { task: true } },
    },
  },
} satisfies Prisma.AiPlatformSelect;

export type PlatformView = Prisma.AiPlatformGetPayload<{
  select: typeof platformFields;
}>;
export type ModelView = PlatformView["models"][number];

export function listPlatforms(db: Database): Promise<PlatformView[]> {
  return db.aiPlatform.findMany({
    select: platformFields,
    orderBy: { createdAt: "asc" },
  });
}

export function findPlatform(db: Database, id: string) {
  return db.aiPlatform.findUnique({ where: { id }, select: platformFields });
}

const lockKey = (vault: Vault, key: string, platformId: string) => ({
  encryptedKey: vault.lock(key, platformId),
  keyLast4: key.slice(-4),
});

export type NewPlatform = {
  name: string;
  kind: AiPlatformKind;
  baseUrl: string | null;
  key: string;
};

/** Returns the id of the new platform. */
export async function addPlatform(
  db: Database,
  vault: Vault,
  { key, ...platform }: NewPlatform,
) {
  const id = randomUUID();
  await db.aiPlatform.create({
    data: { id, ...platform, ...lockKey(vault, key, id) },
  });
  return id;
}

/** Whether the key is paid. It decides what Google may do with the photos. */
export async function setBilling(db: Database, id: string, billingOn: boolean) {
  await db.aiPlatform.updateMany({ where: { id }, data: { billingOn } });
}

export async function removePlatform(db: Database, id: string) {
  await db.aiPlatform.deleteMany({ where: { id } });
}

/** Unlocks the key. Use the result only to call the platform. */
export async function loadConnection(
  db: Database,
  vault: Vault,
  platformId: string,
): Promise<Connection | null> {
  const platform = await db.aiPlatform.findUnique({ where: { id: platformId } });
  if (!platform) return null;
  const { kind, baseUrl, encryptedKey } = platform;
  return { kind, baseUrl, key: vault.unlock(encryptedKey, platformId) };
}

export function addModel(db: Database, platformId: string, modelId: string) {
  const model = { platformId, modelId };
  return db.aiModel.upsert({
    where: { platformId_modelId: model },
    create: model,
    update: {},
    select: { id: true },
  });
}

export async function removeModel(db: Database, id: string) {
  await db.aiModel.deleteMany({ where: { id } });
}

function testFields(result: TestResult) {
  return {
    testedAt: new Date(),
    testPassed: result.passed,
    testedTrick: true,
    testProblem: result.passed ? null : result.problem,
    testDetail: result.passed ? null : result.detail,
    testMs: result.ms,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  };
}

export const noTest = {
  testedAt: null,
  testPassed: null,
  testedTrick: false,
  testProblem: null,
  testDetail: null,
  testMs: null,
  inputTokens: null,
  outputTokens: null,
};

/**
 * "promptId" is the prompt of the test. When another one started meanwhile, the
 * test says nothing any more, and nothing is saved.
 */
export async function saveTest(
  db: Database,
  id: string,
  result: TestResult,
  promptId: string,
) {
  await db.$transaction(async (tx) => {
    await lockAiSettings(tx);
    if ((await loadPrompt(tx)).id !== promptId) return;
    await tx.aiModel.updateMany({ where: { id }, data: testFields(result) });
  });
}

/**
 * Saves a new key. Old test results say nothing about it, so they go. False:
 * another prompt has started since these tests, or another model.
 */
export async function saveKey(
  db: Database,
  vault: Vault,
  platformId: string,
  key: string,
  tests: { id: string; result: TestResult }[],
  promptId: string,
) {
  return db.$transaction(async (tx) => {
    await lockAiSettings(tx);
    const used = await tx.aiRoute.findMany({ where: { model: { platformId } } });
    const isTested = used.every(({ modelId }) => tests.some(({ id }) => id === modelId));
    if (!isTested || (await loadPrompt(tx)).id !== promptId) return false;

    await tx.aiPlatform.update({
      where: { id: platformId },
      data: lockKey(vault, key, platformId),
    });
    await tx.aiModel.updateMany({ where: { platformId }, data: noTest });
    // They passed with the old key. Going back to another prompt tests them again.
    await tx.aiPromptTest.deleteMany({ where: { model: { platformId } } });
    for (const { id, result } of tests) {
      await tx.aiModel.updateMany({ where: { id }, data: testFields(result) });
    }
    return true;
  });
}

/** The models that do a job, the main one first. */
export async function listRoute(db: Database, task: AiTask) {
  const route = await db.aiRoute.findMany({
    where: { task },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      model: {
        select: {
          id: true,
          modelId: true,
          testPassed: true,
          inputPrice: true,
          outputPrice: true,
          platform: {
            select: { id: true, name: true, kind: true, baseUrl: true, billingOn: true },
          },
        },
      },
    },
  });
  // The models are loaded just after the list. When an admin removes one in
  // that moment, it is missing here, although the types do not say so.
  return route.filter(({ model }) => Boolean(model?.platform));
}

/** Puts a model at the end of the list. Only a tested model can be used. */
export async function startUsing(db: Database, task: AiTask, modelId: string) {
  return db.$transaction(async (tx) => {
    await lockAiSettings(tx);
    const model = await tx.aiModel.findUnique({ where: { id: modelId } });
    if (!model?.testPassed) return false;

    const last = await tx.aiRoute.aggregate({
      where: { task },
      _max: { position: true },
    });
    await tx.aiRoute.upsert({
      where: { task_modelId: { task, modelId } },
      create: { task, modelId, position: (last._max.position ?? 0) + 1 },
      update: {},
    });
    return true;
  });
}

/** Saves the admin a click: the very first model that works starts at once. */
export async function startUsingFirst(db: Database, task: AiTask, modelId: string) {
  if ((await db.aiRoute.count({ where: { task } })) > 0) return false;
  return startUsing(db, task, modelId);
}

export async function stopUsing(db: Database, task: AiTask, modelId: string) {
  await db.aiRoute.deleteMany({ where: { task, modelId } });
}

/** Moves a model to the top. The others keep their order behind it. */
export async function makeMain(db: Database, task: AiTask, modelId: string) {
  const first = await db.aiRoute.aggregate({
    where: { task },
    _min: { position: true },
  });
  await db.aiRoute.updateMany({
    where: { task, modelId },
    data: { position: (first._min.position ?? 0) - 1 },
  });
}

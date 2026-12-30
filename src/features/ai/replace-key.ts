import type { Database } from "@/lib/prisma-client";
import type { Vault } from "@/lib/vault";
import type { Connection } from "./connection";
import { findPlatform, loadConnection, saveKey } from "./repository";
import type { TestResult } from "./test-model";

type RunTest = (connection: Connection, modelId: string) => Promise<TestResult>;

/**
 * Tests a new key with the models in use before it replaces the old one, so a
 * wrong key cannot stop Clara. Returns the first test that failed, or null.
 */
export async function replaceKey(
  db: Database,
  vault: Vault,
  platformId: string,
  key: string,
  runTest: RunTest,
) {
  const [platform, connection] = await Promise.all([
    findPlatform(db, platformId),
    loadConnection(db, vault, platformId),
  ]);
  if (!platform || !connection) return null;

  const tests = await Promise.all(
    platform.models
      .filter(({ routes }) => routes.length > 0)
      .map(async ({ id, modelId }) => ({
        id,
        modelId,
        result: await runTest({ ...connection, key }, modelId),
      })),
  );
  for (const { modelId, result } of tests) {
    if (!result.passed) return { modelId, ...result };
  }
  await saveKey(db, vault, platformId, key, tests);
  return null;
}

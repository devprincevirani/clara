import type { Database } from "@/lib/prisma-client";
import type { Vault } from "@/lib/vault";
import type { AiProblem } from "./problem";
import { savePassed } from "./prompt-repository";
import type { RunTest } from "./replace-key";
import { listRoute, loadConnection } from "./repository";
import type { Reading } from "./test-model";

export type TestAnswer =
  | { status: "passed"; id: string; readings: Reading[] }
  | { status: "failed"; model: string; problem: AiProblem; readings: Reading[] }
  /** No model is in use any more. */
  | { status: "changed" };

/**
 * Lets every model in use read our labels with a new text. Shoppers keep the old
 * one. Only a text that passed gets an id, and only an id can be used.
 */
export async function testPrompt(
  db: Database,
  vault: Vault,
  text: string,
  staffId: string,
  runTest: RunTest,
): Promise<TestAnswer> {
  const route = await listRoute(db, "READ_LABEL");
  const tests = await Promise.all(
    route.map(async ({ model: { id, modelId, platform } }) => {
      const connection = await loadConnection(db, vault, platform.id);
      const result = connection && (await runTest(connection, modelId, text));
      return { modelId: id, name: modelId, result };
    }),
  );

  const passed: { modelId: string; result: NonNullable<(typeof tests)[number]["result"]> }[] = [];
  for (const { modelId, name, result } of tests) {
    if (!result) return { status: "changed" };
    if (!result.passed) {
      const { problem, readings = [] } = result;
      return { status: "failed", model: name, problem, readings };
    }
    passed.push({ modelId, result });
  }
  const [main] = passed;
  if (!main) return { status: "changed" };
  const id = await savePassed(db, text, staffId, passed);
  return { status: "passed", id, readings: main.result.readings ?? [] };
}

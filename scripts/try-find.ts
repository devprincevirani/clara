/**
 * Shows what Clara finds about an ingredient, and what her checks leave out. Uses
 * the main AI model of the local database. Nothing is saved.
 * npm run find -- "Sorbitol (INS 420)" "Caffeine"
 * npm run find -- --no-ai "Caffeine"   only the official texts
 */
import { existsSync } from "node:fs";
import { createModel } from "@/features/ai/connection";
import { explainFailure } from "@/features/ai/problem";
import { loadPrompt } from "@/features/ai/prompt-in-use";
import { listRoute, loadConnection } from "@/features/ai/repository";
import { lookUp } from "@/features/ingredients/find/look-up";
import { createReadPage } from "@/features/ingredients/find/read-page";
import { writeRecord } from "@/features/ingredients/find/write-record";
import { extractInsNumbers } from "@/features/ingredients/ins-number";
import { createPrismaClient } from "@/lib/prisma-client";
import { createVault } from "@/lib/vault";

if (existsSync(".env")) process.loadEnvFile(".env");
const names = process.argv.slice(2).filter((word) => word !== "--no-ai");
const withAi = !process.argv.includes("--no-ai");
if (names.length === 0) throw new Error('Use: npm run find -- "Caffeine"');

const db = createPrismaClient(process.env.DATABASE_URL!);
const read = createReadPage();

async function loadModel() {
  const [main] = await listRoute(db, "READ_LABEL");
  if (!main) throw new Error("No AI model is in use. Choose one in the AI settings.");
  const vault = createVault(process.env.ENCRYPTION_KEY!);
  const connection = await loadConnection(db, vault, main.model.platform.id);
  return createModel(connection!, main.model.modelId);
}

try {
  const model = withAi ? await loadModel() : null;
  const [find, compare] = await Promise.all([
    loadPrompt(db, "FIND_FACTS"),
    loadPrompt(db, "CHECK_FACTS"),
  ]);
  for (const label of names) {
    const start = performance.now();
    const seconds = () => `${((performance.now() - start) / 1000).toFixed(1)} s`;
    const { rest, numbers } = extractInsNumbers(label.replace(/[()]/g, " "));
    const wanted = { name: rest || label, numbers: numbers.map(({ number }) => number) };
    const stop = AbortSignal.timeout(60_000);
    const lookup = await lookUp(wanted, read, stop);
    console.log(`\n=== ${label}: ${lookup.passages.length} texts after ${seconds()}`);
    console.log(`    Names: ${lookup.names.join(" | ")}`);
    for (const { place, source, text } of lookup.passages) {
      console.log(`    - ${place}, ${source.section}: ${text.length} letters`);
    }
    if (lookup.failed.length > 0) console.log(`    No answer from: ${lookup.failed.join(", ")}`);
    if (!model || lookup.passages.length === 0) continue;

    const prompts = { find: find.text, compare: compare.text };
    const used = { input: 0, output: 0, calls: 0 };
    const written = await writeRecord(model, prompts, wanted, lookup, stop, (tokens) => {
      used.calls++;
      used.input += tokens.inputTokens ?? 0;
      used.output += tokens.outputTokens ?? 0;
    }).catch((error) => explainFailure(error, ""));
    if ("problem" in written) {
      console.log(`    The AI did not answer: ${written.problem}`);
      continue;
    }
    const { record, leftOut } = written;
    console.log(`    AI done after ${seconds()}, ${used.calls} calls, ${used.input} + ${used.output} tokens`);
    if (!record) console.log("    NOTHING FOUND");
    else {
      const { displayName, kind, insNumber, allergens, isAddedSugar } = record;
      console.log(`    ${displayName} | ${kind} ${insNumber ?? ""} | ${allergens} | sugar: ${isAddedSugar}`);
      for (const { kind, who, text, mgPerKg, quote, source } of record.facts) {
        console.log(`\n    ${kind}${who ? ` (${who})` : ""}: ${text}${mgPerKg ? ` [${mgPerKg} mg/kg]` : ""}`);
        console.log(`      ${source?.publisher}, ${source?.section}: "${quote}"`);
      }
    }
    for (const { draft, problem } of leftOut) {
      console.log(`\n    LEFT OUT (${problem}) ${draft.kind} ${draft.who}: ${draft.text}`);
      console.log(`      ${draft.source}: "${draft.quote}"`);
    }
  }
} finally {
  await db.$disconnect();
}

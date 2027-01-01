import "server-only";
import type { SearchResult } from "@/generated/prisma/enums";
import { limits } from "@/config/limits";
import { createModel } from "@/features/ai/connection";
import { costOf, priceOf } from "@/features/ai/price";
import { explainFailure } from "@/features/ai/problem";
import { loadPrompt } from "@/features/ai/prompt-in-use";
import { listRoute } from "@/features/ai/repository";
import { connect } from "@/features/ai/server";
import { countSearch } from "@/features/scan/photo-limit";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import type { UnknownName } from "../unknown-names";
import type { FactPrompts } from "./ask";
import { lookUp, type Lookup, type Wanted } from "./look-up";
import { endSearch, type SearchEnd } from "./queue";
import { createReadPage } from "./read-page";
import { saveFound, joinKnown } from "./save-found";
import { writeRecord, type FoundRecord } from "./write-record";

const readPage = createReadPage(env.SOURCES_BASE_URL);

/** More at the same moment would only meet the limits of an AI platform sooner. */
const atTheSameTime = 2;

/** A search needs about ten seconds. With less time left, we do not start one. */
const shortest = 12_000;

type Route = Awaited<ReturnType<typeof listRoute>>;

/** Without a model in use there is nobody who could write, so nothing is searched. */
export const canSearch = async () => (await listRoute(db, "READ_LABEL")).length > 0;

/**
 * Looks up every name and saves what it finds. Runs after the shopper has the
 * answer. An error in one search does not stop the others.
 */
export async function runSearches(names: UnknownName[]) {
  if (names.length === 0) return;
  const end = Date.now() + limits.searches.seconds * 1000;
  const stop = AbortSignal.timeout(limits.searches.seconds * 1000);
  const [route, find, compare] = await Promise.all([
    listRoute(db, "READ_LABEL"),
    loadPrompt(db, "FIND_FACTS"),
    loadPrompt(db, "CHECK_FACTS"),
  ]);
  const prompts = { find: find.text, compare: compare.text };

  const waiting = [...names];
  const work = async () => {
    for (let name = waiting.shift(); name; name = waiting.shift()) {
      let result: SearchEnd = "notStarted";
      if (end - Date.now() > shortest) {
        result = await search(name, route, prompts, stop).catch(() => "failed" as const);
      }
      // The name of an ingredient may be private text by mistake, so no log has it.
      if (result === "failed") console.error("A search for an ingredient failed.");
      await endSearch(db, name.normalized, result);
    }
  };
  await Promise.all(Array.from({ length: atTheSameTime }, work));
}

async function search(
  word: UnknownName,
  route: Route,
  prompts: FactPrompts,
  stop: AbortSignal,
): Promise<SearchEnd> {
  const wanted = { name: word.sample, numbers: word.numbers };
  const lookup = await lookUp(wanted, readPage, stop);
  const nothing = lookup.failed.length > 0 ? "nothingYet" : "nothing";

  const known = await joinKnown(db, word, {
    aliases: lookup.names,
    insNumber: lookup.additive?.ins ?? null,
  });
  if (known) return known === "known" ? "found" : "nothing";

  if (lookup.passages.length === 0) return nothing;
  if (!(await countSearch(db))) return "dayFull";

  const written = await askModels(route, prompts, wanted, lookup, stop);
  if (typeof written === "string") return written;
  if (!written.record) return nothing;
  return (await saveFound(db, word, written.record)) === "taken" ? "nothing" : "found";
}

/** The main model first, and a backup when it fails. Notes what each one used. */
async function askModels(
  route: Route,
  prompts: FactPrompts,
  wanted: Wanted,
  lookup: Lookup,
  stop: AbortSignal,
): Promise<{ record: FoundRecord | null } | "busy" | "failed"> {
  let end: "busy" | "failed" = "failed";
  let attempt = 0;
  for (const { model } of route) {
    const connection = await connect(model.platform.id);
    if (!connection || stop.aborted) continue;
    attempt++;
    const start = performance.now();
    const answers: { inputTokens: number | null; outputTokens: number | null }[] = [];
    const note = async (result: SearchResult) => {
      const sum = (kind: "inputTokens" | "outputTokens") =>
        answers.length === 0 || answers.some((answer) => answer[kind] === null)
          ? null
          : answers.reduce((total, answer) => total + answer[kind]!, 0);
      const tokens = { inputTokens: sum("inputTokens"), outputTokens: sum("outputTokens") };
      await db.factSearch.create({
        data: {
          attempt,
          result,
          platform: model.platform.name,
          modelId: model.modelId,
          ms: Math.round(performance.now() - start),
          ...tokens,
          cost: costOf(tokens, priceOf(model)),
        },
      });
    };
    try {
      const { record } = await writeRecord(
        createModel(connection, model.modelId),
        prompts,
        wanted,
        lookup,
        stop,
        (tokens) => answers.push(tokens),
      );
      await note(record ? "FOUND" : "NOTHING");
      return { record };
    } catch (error) {
      await note("FAILED");
      const { problem } = explainFailure(error, "");
      // Only the kind of problem, never what the platform said.
      console.error(`Model ${model.modelId} could not write about an ingredient: ${problem}`);
      end = problem === "limit" ? "busy" : "failed";
    }
  }
  return end;
}

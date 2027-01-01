import type { Database } from "@/lib/prisma-client";
import { allItems, buildResult, matchedIds } from "./build-result";
import { loadLookups } from "./find/queue";
import { matchLabel, type MatchedLabel } from "./match";
import { loadIngredientDetails, loadIngredientIndex } from "./repository";
import { unknownNames, type UnknownName } from "./unknown-names";

/** The label with our records, and the names that we do not have. */
export async function matchText(db: Database, text: string) {
  const label = matchLabel(text, await loadIngredientIndex(db));
  return { label, unknown: unknownNames(label) };
}

/** The full result for the shopper, using only the database. */
export async function explainMatched(
  db: Database,
  { label, unknown }: { label: MatchedLabel; unknown: UnknownName[] },
  locale: string,
) {
  const ids = [...new Set(allItems(label.items).flatMap(matchedIds))];
  const [details, lookups] = await Promise.all([
    loadIngredientDetails(db, ids, locale),
    loadLookups(db, unknown),
  ]);
  return buildResult(label, details, lookups);
}

/** From label text to the full result. */
export async function explainLabel(db: Database, text: string, locale: string) {
  const matched = await matchText(db, text);
  return { result: await explainMatched(db, matched, locale), unknown: matched.unknown };
}

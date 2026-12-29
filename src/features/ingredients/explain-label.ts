import type { Database } from "@/lib/prisma-client";
import { allItems, buildResult, matchedIds } from "./build-result";
import { matchLabel } from "./match";
import { loadIngredientDetails, loadIngredientIndex } from "./repository";
import { unknownNames } from "./unknown-names";

/** From label text to the full result, using only the database. */
export async function explainLabel(db: Database, text: string, locale: string) {
  const label = matchLabel(text, await loadIngredientIndex(db));
  const ids = [...new Set(allItems(label.items).flatMap(matchedIds))];
  const details = await loadIngredientDetails(db, ids, locale);

  return {
    result: buildResult(label, details),
    unknown: unknownNames(label),
  };
}

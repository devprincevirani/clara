import type { LookupPlaceId } from "@/config/lookup-places";
import { extractInsNumbers } from "../ins-number";
import { baseNumber, nameKey, sharesAllWords, splitBrackets } from "./names";
import type { Passage } from "./passage";
import * as codex from "./places/codex";
import { findInFssai } from "./places/fssai";
import { findEvaluation, type Evaluation, type Limit } from "./places/jecfa";
import { findInMedlinePlus } from "./places/medlineplus";
import { pageLists } from "./places/page-lists";
import type { ReadPage } from "./read-page";

/** An ingredient as the label names it. */
export type Wanted = {
  name: string;
  /** The INS numbers that stand with the name. */
  numbers: string[];
};

/** All that the official sources say. No AI has seen it yet. */
export type Lookup = {
  /** Every name that means this ingredient, the one from the label first. */
  names: string[];
  additive: codex.Additive | null;
  limit: Limit | null;
  passages: Passage[];
  /** The places that answered, and those that did not. */
  lookedIn: LookupPlaceId[];
  failed: LookupPlaceId[];
};

/** Of two spellings the first one stays. */
function uniqueNames(names: string[]) {
  const unique = new Map<string, string>();
  for (const name of names) {
    const key = nameKey(name);
    if (key && !unique.has(key)) unique.set(key, name);
  }
  return [...unique.values()];
}

/** Searching with more names costs time and finds nothing new. */
const mostNames = 3;

const sameBase = (a: string, b: string) => baseNumber(a) === baseNumber(b);

/**
 * Looks in every place. One that is down or has changed its page does not stop
 * the others. Our code alone decides whether a page is about the ingredient: by
 * its name, or by its number.
 */
export async function lookUp(
  { name, numbers }: Wanted,
  read: ReadPage,
  stop: AbortSignal,
): Promise<Lookup> {
  const failed = new Set<LookupPlaceId>();
  const ask = async <T>(place: LookupPlaceId, question: () => Promise<T>, nothing: T) => {
    try {
      return await question();
    } catch {
      failed.add(place);
      return nothing;
    }
  };

  // "INS 955" has no name. Then only the list of Codex can tell what it is.
  const isOnlyNumber = !extractInsNumbers(name).rest;
  const findLimit = (name: string) =>
    ask<Evaluation | null>("jecfa", () => findEvaluation(name, read, stop), null);

  const [additives, ownEvaluation] = await Promise.all([
    ask("codex", () => codex.loadAdditives(read, stop), []),
    isOnlyNumber ? null : findLimit(name),
  ]);
  const listed = isOnlyNumber
    ? codex.byNumber(additives, numbers[0] ?? "")
    : findListed(additives, name, numbers, ownEvaluation);

  // The name says one thing and the number another. We do not guess which.
  const ownNumbers = listed
    ? [listed, ...(listed.ins ? [] : codex.formsOf(additives, listed))].flatMap(({ ins }) => ins ?? [])
    : [];
  const disagrees =
    ownNumbers.length > 0 &&
    numbers.length > 0 &&
    !numbers.some((number) => ownNumbers.some((own) => sameBase(own, number)));

  const additive =
    listed && !disagrees
      ? await ask("codex", () => codex.readAdditive(additives, listed, read, stop), null)
      : null;
  const listedNames = additive ? [...splitBrackets(additive.name), ...additive.synonyms] : [];

  let evaluation = ownEvaluation;
  if (!evaluation && additive) evaluation = await findLimit(listedNames[0]!);
  const isSame =
    !additive?.ins ||
    !evaluation?.numbers.length ||
    evaluation.numbers.some((number) => sameBase(number, additive.ins!));
  if (!isSame) evaluation = null;

  const names = uniqueNames([
    ...(isOnlyNumber ? [] : [name]),
    ...listedNames,
    ...(evaluation ? [evaluation.name, ...evaluation.synonyms] : []),
  ]);
  const searched = names.slice(0, mostNames);

  const found =
    disagrees || searched.length === 0
      ? []
      : await Promise.all([
          ask("fssai", () => findInFssai(searched), []),
          ask("medlineplus", () => findInMedlinePlus(searched, read, stop), []),
          ...pageLists.map(({ place, find }) => ask(place, () => find(searched, read, stop), [])),
        ]);

  const places: LookupPlaceId[] = [
    "fssai",
    "jecfa",
    "codex",
    "medlineplus",
    ...pageLists.map(({ place }) => place),
  ];
  return {
    names,
    additive,
    limit: disagrees ? null : (evaluation?.limit ?? null),
    passages: [...(additive ? [additive.passage] : []), ...found.flat()],
    lookedIn: places.filter((place) => !failed.has(place)),
    failed: [...failed],
  };
}

/**
 * The additive of Codex that has this name. When Codex writes the name in another
 * way, WHO may know it, or the number on the label points to it. A number alone is
 * not enough, because a label can have a wrong one.
 */
function findListed(
  additives: codex.ListedAdditive[],
  name: string,
  numbers: string[],
  evaluation: Evaluation | null,
) {
  const named = codex.byName(additives, name);
  if (named) return named;
  for (const number of evaluation?.numbers ?? []) {
    const known = codex.byNumber(additives, number);
    if (known) return known;
  }
  for (const number of numbers) {
    const numbered = codex.byNumber(additives, number);
    if (numbered && sharesAllWords(numbered.name, name)) return numbered;
  }
  return null;
}

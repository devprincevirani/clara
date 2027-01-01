import { hardWordsIn } from "@/config/simple-words";
import { verdictWords } from "@/config/wording";
import type { reasons } from "@/features/ai/prompts/find-facts";
import { findAllergenWords } from "../allergen-words";
import type { FactKind, IngredientFact } from "../result";
import { forMentions, mentions } from "./names";
import type { Passage } from "./passage";

/** A fact as the AI wrote it. Nothing in it is proven yet. */
export type Draft = {
  kind: Exclude<FactKind, "CAUTION">;
  text: string;
  who: string;
  /** "T1" is the first text. */
  source: string;
  quote: string;
};

/** A fact that passed every check of our code, and the text that proves it. */
export type ProvenFact = { fact: IngredientFact & { quote: string }; passage: Passage };

/** Why a fact was left out. "notProven" comes from the second AI call. */
export type FactProblem = keyof typeof reasons;

const most = { text: 320, who: 70, quote: 700 };

type Word = { word: string; from: number; to: number };

const wordsOf = (text: string): Word[] =>
  [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map((match) => ({
    word: match[0].toLowerCase(),
    from: match.index,
    to: match.index + match[0].length,
  }));

/**
 * Finds the words of a quote in the official text, one after the other and with
 * none left out. Gives the piece of the text itself, so what a shopper reads is
 * never the copy of the AI.
 */
export function findQuote(text: string, quote: string): string | null {
  const wanted = wordsOf(quote);
  const words = wordsOf(text);
  if (wanted.length < 2) return null;
  for (let at = 0; at + wanted.length <= words.length; at++) {
    if (wanted.every(({ word }, place) => words[at + place]!.word === word)) {
      const to = words[at + wanted.length - 1]!.to;
      const ending = text.slice(to).match(/^[)\]%”"'’]*[.!?]?/)?.[0] ?? "";
      return text.slice(words[at]!.from, to) + ending;
    }
  }
  return null;
}

/** Stands in a quote where items of a list are left out. */
export const leftOutSign = " … ";

/** Most letters between the start of a list and one of its items. */
const longestList = 2000;

/**
 * "You should ask your doctor if you: Are pregnant. Have high blood pressure." For
 * the last item, the proof is the start of the list and that item. Gives both,
 * with a sign for what is left out.
 */
function findInList(text: string, quote: string): string | null {
  const colon = quote.indexOf(":");
  if (colon < 0) return null;
  const start = findQuote(text, quote.slice(0, colon));
  if (!start) return null;
  const end = text.indexOf(start) + start.length;
  // Another ":" begins another list.
  const list = text.slice(end).match(/^\s*:([^:]*)/)?.[1]?.slice(0, longestList);
  const item = list && findQuote(list, quote.slice(colon + 1));
  return item ? `${start}:${leftOutSign}${item}` : null;
}

/** Words that tell somebody to take less of it, or none. */
const advice =
  /\b(?:avoid|limit|caution|unsuitable|not (?:recommended|suitable|advised)|should|must not|do not|cannot|check with|ask|talk to|unsafe|risk|harm\w*)\b/i;

/**
 * "Have high blood pressure." alone says nothing. Puts the start of its list in
 * front, as in "You should ask your doctor if you:". Null when that gives no advice.
 */
function withListStart(text: string, item: string): string | null {
  const at = text.indexOf(item);
  const colon = text.lastIndexOf(":", at);
  // An item with its own ":" is the start of another list.
  if (at < 0 || colon < 0 || at - colon > longestList || item.includes(":")) return null;
  const start = text.slice(0, colon).split(/(?<=[.!?])\s+/).at(-1)!;
  return advice.test(start) ? `${start}:${leftOutSign}${item}` : null;
}

/** Where a new item of a list starts in a law: "(ii)" or "5. ". */
const itemStart = /\((?:[ivx]+|[a-z])\)\*?|(?<![\d.])\d{1,2}\.\s/g;

/**
 * FSSAI lists warnings as "(ii) Not recommended for ... (if Aspartame is added)
 * (iii) Not recommended for ... (if Saccharin is added)". The name often comes at
 * the end, so half an item does not say what it is about. Gives the whole item.
 */
export function wholeItem(text: string, quote: string) {
  const from = text.indexOf(quote);
  const to = from + quote.length;
  const starts = [...text.matchAll(itemStart)];
  const before = starts.findLast((match) => match.index + match[0].length <= from);
  const next = starts.find((match) => match.index >= to);
  if (!before || !next) return quote;
  return text.slice(before.index + before[0].length, next.index).trim();
}

const units: [string, RegExp][] = [
  ["mcg", /^(?:mcg|µg|μg|micrograms?)\b/],
  ["mg", /^(?:mg|milligrams?)\b/],
  ["kg", /^(?:kg|kilograms?|kilos?)\b/],
  ["g", /^(?:g|gm|gms|grams?)\b/],
  ["ml", /^(?:ml|millilit(?:er|re)s?)\b/],
  ["l", /^(?:l|lit(?:er|re)s?)\b/],
  ["%", /^(?:%|per ?cent\b)/],
  ["year", /^years?\b/],
  ["month", /^months?\b/],
  ["week", /^weeks?\b/],
  ["day", /^days?\b/],
  ["hour", /^hours?\b/],
];

// "one" is left out, because it mostly is no amount, as in "one of them".
const numberWords = ["zero", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Every number of a text with its unit: "400mg" and "400 milligrams" are the same. */
function amountsOf(text: string) {
  const plain = text
    .toLowerCase()
    .replace(/(\d)[, ](?=\d{3}(?!\d))/g, "$1")
    .replace(/\p{L}+/gu, (word) => {
      const number = numberWords.indexOf(word);
      return number >= 0 ? String(number) : word;
    });
  return [...plain.matchAll(/\d+(?:\.\d+)?/g)].map((match) => {
    const rest = plain.slice(match.index + match[0].length).replace(/^[\s-]+/, "");
    return {
      number: Number(match[0]),
      unit: units.find(([, pattern]) => pattern.test(rest))?.[0] ?? null,
    };
  });
}

/** True when each number of our text is in the quote too, with the same unit. */
export function hasSameNumbers(text: string, quote: string) {
  const proven = amountsOf(quote);
  return amountsOf(text).every(({ number, unit }) =>
    proven.some((other) => other.number === number && (!unit || other.unit === unit)),
  );
}

/**
 * "It has no side effects" is never a fact for us: a source that says nothing, or
 * that says it only for some people, would sound like a promise.
 */
const noEffect =
  /\b(?:no|not|never|without|free (?:of|from)|nor)\b(?:\s+\S+){0,6}?\s+(?:effects?|risks?|harm|hurts?|concerns?|problems?|dangers?|limits?|allergens?|allerg(?:y|ies|ic)|cancer)\b/i;

/** The title of a page about an illness, such as "Lactose Intolerance". */
const illness = /\b(?:intolerance|allergy|disease|syndrome|disorders?|deficiency)\b/i;

const pills = /\b(?:supplement|pill|capsule|tablet)s?\b/i;

const isDaily = /\b(?:day|daily|24 hours)\b/i;
const isMost =
  /\b(?:up to|at most|maximum|limit|(?:no|not) (?:more|higher) than|(?:not|never) exceed\w*|less than|below|under)\b/i;

const clean = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/(\d)(mg|mcg|g|kg|ml)\b/g, "$1 $2")
    // Shoppers in India know the British spelling.
    .replace(/\b(colo|flavo)r/gi, "$1ur")
    .replace(/\bfiber/gi, "fibre")
    // FSSAI writes "below -12 months".
    .replace(/(^|\s)-(?=\d)/g, "$1")
    .trim();

const person =
  /\b(?:people|women|woman|mothers?|men|child|children|teens?|teenagers?|adults?|infants?|babies|baby|girls?|boys?|patients?|anyone|everyone)\b/i;

function tidyGroup(who: string) {
  const group = clean(who)
    .replace(/\b(?:persons|individuals)\b/gi, "people")
    .replace(/\byour\b/gi, "their");
  if (!group || person.test(group)) return group;
  if (/^(?:are|have|take|suffer|get|feel)\b/i.test(group)) return `people who ${group}`;
  return /(?:pregnant|breastfeeding)$/i.test(group) ? `${group} women` : `people with ${group}`;
}

/** A study with rats says nothing certain about people, and often a source rejects it. */
const animals = /\b(?:rats?|mice|mouse|rodents?|rabbits?|hamsters?|animals?|in vitro|cell cultures?)\b/i;

/** FSSAI marks changes in the law with "1[5." and "(ii)*", which means nothing here. */
const withoutMark = (quote: string) =>
  quote.replace(/^(?:\d?\[)?(?:\(?(?:[ivx]+|[a-z])\)|\d{1,2}\.(?=\s))\*?\s*/, "").replace(/\]$/, "");

/** A hard word is no lie, so the last time it may stay. */
export const hasHardWord = ({ who, text }: Pick<Draft, "who" | "text">) =>
  // "a laxative effect (you need the toilet more)" explains the word.
  hardWordsIn(`${who} ${text}`.replace(/\S+(?: \S+)? \([^)]*\)/g, "")).length > 0;

/** Checks one fact with code. No AI takes part in this. */
export function checkFact(
  draft: Draft,
  passages: Passage[],
  names: string[],
): ProvenFact | { problem: FactProblem } {
  const passage = passages[Number(draft.source.match(/^T(\d+)$/)?.[1]) - 1];
  if (!passage) return { problem: "source" };

  const copied = findQuote(passage.text, draft.quote) ?? findInList(passage.text, draft.quote);
  if (!copied) return { problem: "quote" };

  const isNamed = (text: string) => names.some((name) => mentions(forMentions(text), name));
  const isEnough = passage.isOnlyAbout || isNamed(copied);
  const whole = isEnough ? copied : wholeItem(passage.text, copied);
  const isAdvice = draft.kind !== "AVOID" || advice.test(whole);
  const quote = withoutMark(isAdvice ? whole : (withListStart(passage.text, whole) ?? ""));
  if (!quote) return { problem: "noAdvice" };
  if (!isEnough && !isNamed(quote)) return { problem: "otherIngredient" };
  if (quote.length > most.quote) return { problem: "quote" };

  // The law says no more than this, so the AI may not add advice of its own.
  const isLaw = draft.kind === "AVOID" && /\bnot recommended for\b/i.test(quote);
  const text = isLaw ? "It is not recommended for them." : clean(draft.text);
  const who =
    draft.kind === "AVOID" ? tidyGroup(draft.who) : "";
  const isPlain = (part: string) => !/[<>{}\[\]*_#|]|https?:|www\./i.test(part);
  if (text.length < 8 || text.length > most.text || who.length > most.who) return { problem: "form" };
  if (!isPlain(text) || !isPlain(who) || (draft.kind === "AVOID" && !who)) return { problem: "form" };

  const words = `${who} ${text}`;
  if (verdictWords.test(words)) return { problem: "verdict" };
  if (noEffect.test(words)) return { problem: "noEffect" };
  // What happens to people with an illness must not sound true for everybody.
  const ill = passage.isOnlyAbout ? null : passage.source.section.match(illness)?.[0];
  const isAboutPeople = draft.kind !== "WHAT" && draft.kind !== "WHY";
  if (ill && isAboutPeople && !words.toLowerCase().includes(ill.toLowerCase())) {
    return { problem: "onlyForIll" };
  }
  if (isAboutPeople && animals.test(`${words} ${quote}`)) return { problem: "animals" };
  // Turmeric in food is not the same as a pill with a lot of it.
  if (isAboutPeople && pills.test(quote) && !pills.test(words)) return { problem: "onlyPills" };
  if (!hasSameNumbers(words, quote)) return { problem: "number" };
  // Only our own word list speaks about allergens. Here the AI may repeat one that
  // the source names, as in "made from milk", and add none.
  const proven = findAllergenWords(`${names.join(", ")}, ${quote}`).map(({ group }) => group);
  if (findAllergenWords(words).some(({ group }) => !proven.includes(group))) {
    return { problem: "allergen" };
  }
  // A rule for factories, such as "145 parts per million", is no limit for a person,
  // and neither is "240 mg a day is about three cups of coffee".
  const isLimit = (part: string) => isDaily.test(part) && isMost.test(part);
  if (draft.kind === "LIMIT" && !(isLimit(text) && isLimit(quote))) return { problem: "notDaily" };

  return {
    fact: {
      kind: draft.kind,
      text: text.charAt(0).toUpperCase() + text.slice(1),
      who: who ? who.charAt(0).toLowerCase() + who.slice(1) : null,
      mgPerKg: draft.kind === "LIMIT" ? perKilogram(quote, text) : null,
      quote,
      source: passage.source,
    },
    passage,
  };
}

/**
 * "3 mg per kg of body weight a day". Our code reads it from the source, not the
 * AI. Null when the source names several amounts, because then we cannot be sure.
 */
export function perKilogram(quote: string, text: string) {
  const amounts = [
    ...quote.matchAll(
      /(\d+(?:\.\d+)?)\s*(?:mg|milligrams?)\s*(?:\/|per|for each|for every)\s*(?:kg|kilogram|kilo)\b/gi,
    ),
  ].map((match) => Number(match[1]));
  const [amount] = amounts;
  const isSaid = amountsOf(text).some(({ number }) => number === amount);
  return amount !== undefined && isSaid && new Set(amounts).size === 1 ? amount : null;
}

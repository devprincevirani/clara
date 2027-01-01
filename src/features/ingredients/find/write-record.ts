import type { LanguageModel } from "ai";
import type { AdditiveClass } from "@/config/additive-classes";
import { isAddedSugarName } from "@/config/added-sugars";
import type { LookupPlaceId } from "@/config/lookup-places";
import { limits } from "@/config/limits";
import type { AllergenGroup, FactKind, IngredientKind } from "@/generated/prisma/enums";
import { findAllergenWords } from "../allergen-words";
import { extractInsNumbers } from "../ins-number";
import { normalizeName } from "../normalize";
import type { IngredientFact } from "../result";
import { compareFacts, writeDrafts, type Before, type FactPrompts, type Tokens } from "./ask";
import { checkFact, hasHardWord, type Draft, type ProvenFact } from "./check-fact";
import { isInLaw, readLaw } from "./law-groups";
import type { Lookup, Wanted } from "./look-up";
import { findMissed, type Missed } from "./missed";
import { baseNumber, nameKey, sentenceCase, splitBrackets } from "./names";

/** A new record, ready to be saved. Only the sentences are from AI. */
export type FoundRecord = {
  displayName: string;
  name: string;
  aliases: string[];
  kind: IngredientKind;
  insNumber: string | null;
  functionalClasses: AdditiveClass[];
  isAddedSugar: boolean;
  allergens: AllergenGroup[];
  facts: IngredientFact[];
  lookedIn: LookupPlaceId[];
};

/** Most facts of each kind, in the order in which a shopper reads them. */
const mostFacts: [Exclude<FactKind, "CAUTION">, number][] = [
  ["WHAT", 1],
  ["WHY", 1],
  ["AVOID", 12],
  ["EFFECT", 4],
  ["LIMIT", 1],
];

const littleWords = new Set(
  "a an and are as at be can cause could for from have if in is it its make may more much of on or some that the their them they this to too when which who with you your".split(" "),
);

/** How many of the words that matter in the shorter text are in the other one: 0 to 1. */
function sameWords(a: string, b: string) {
  const [short, long] = [a, b]
    .map((text) => new Set(normalizeName(text).split(" ").filter((word) => !littleWords.has(word))))
    .sort((one, two) => one.size - two.size);
  return [...short!].filter((word) => long!.has(word)).length / Math.max(1, short!.size);
}

/** FSSAI prints the same warning on several pages, so the same words prove both. */
const saysTheSame = (a: IngredientFact, b: IngredientFact) =>
  sameWords(a.text, b.text) >= (sameWords(a.quote!, b.quote!) >= 0.8 ? 0.5 : 0.8);

/**
 * What helps most comes first: the groups that the law of India names, and effects
 * that depend on the amount or on the person.
 */
const isSpecial = ({ kind, text, source }: IngredientFact) =>
  kind === "AVOID"
    ? source?.publisher === "FSSAI"
    : /too much|large amount|more than|a lot of|\d|long time|years|people who|children|pregnan/i.test(text);

/**
 * True when "pregnant or breastfeeding women" already speaks for "pregnant women".
 * "Children who have fits" does not speak for all children.
 */
function speaksFor(other: string, who: string) {
  const key = (group: string) => nameKey(group.replace(/\byoung\b/i, ""));
  if (key(other) === key(who)) return true;
  const groups = other.split(/,| or | and /);
  return groups.length > 1 && groups.some((group) => sameWords(group, who) === 1);
}

/** The facts in the order of the page, and nothing twice. */
function choose(all: IngredientFact[]) {
  const facts = [...all.filter(isSpecial), ...all.filter((fact) => !isSpecial(fact))];
  const unique = facts.filter((fact, place) => {
    const others = facts.filter((other, at) => at !== place && other.kind === fact.kind);
    if (fact.kind !== "AVOID") {
      return !others.some((other) => facts.indexOf(other) < place && saysTheSame(other, fact));
    }
    // Of two facts about the same people the first stays, or the one for more people.
    // Only the law itself can speak for the law.
    return !others.some(
      (other) =>
        isSpecial(other) >= isSpecial(fact) &&
        speaksFor(other.who!, fact.who!) &&
        (facts.indexOf(other) < place || !speaksFor(fact.who!, other.who!)),
    );
  });
  return mostFacts.flatMap(([kind, most]) =>
    unique.filter((fact) => fact.kind === kind).slice(0, most),
  );
}

/** The limit of WHO and FAO. Our code writes this sentence, so no AI can change the number. */
function limitFact({ limit }: Lookup): IngredientFact[] {
  if (!limit) return [];
  const { mgPerKg, isForGroup, quote, source } = limit;
  const amount =
    mgPerKg === null
      ? "The experts of WHO and FAO saw no need for a limit in numbers."
      : `Up to ${mgPerKg} mg a day for each kg of body weight.`;
  const group = isForGroup ? " They looked at it together with similar additives." : "";
  const shared = isForGroup ? " This counts for it and similar additives together." : "";
  return [
    {
      kind: "LIMIT",
      text: amount + (mgPerKg === null ? group : shared),
      who: null,
      mgPerKg,
      quote,
      source,
    },
  ];
}

/** For an additive we always know what it is, also when the AI wrote nothing. */
function additiveFact({ additive }: Lookup): IngredientFact[] {
  const job = additive?.classes[0]?.replaceAll("-", " ");
  const article = job && /^[aeiou]/.test(job) ? "an" : "a";
  if (!additive || !job) return [];
  return [
    {
      kind: "WHAT",
      text: `A food additive, used as ${article} ${job}.`,
      who: null,
      mgPerKg: null,
      quote: additive.passage.text,
      source: additive.passage.source,
    },
  ];
}

export type Written = {
  /** Null: the texts do not say what the ingredient is. */
  record: FoundRecord | null;
  /** What was left out in the end, and why. Nobody stores it. */
  leftOut: Before["leftOut"];
};

/**
 * The AI writes, our code checks, and the AI compares what is left with the
 * source. A fact that fails is left out, and the others stay. The AI is asked once
 * more, to correct the failed ones and to look at the sentences it has skipped.
 */
export async function writeRecord(
  model: LanguageModel,
  prompts: FactPrompts,
  wanted: Wanted,
  lookup: Lookup,
  stop: AbortSignal,
  /** Hears about every answer, because each one costs money. */
  onTokens: (tokens: Tokens) => void,
): Promise<Written> {
  const { names, passages, additive } = lookup;
  const proven: IngredientFact[] = [];
  let leftOut: Before["leftOut"] = [];
  let missed: Missed[] = [];

  for (const round of ["first", "last"] as const) {
    const before = round === "last" ? { proven, leftOut, missed } : undefined;
    const written = await writeDrafts(model, prompts.find, names, passages, stop, before);
    onTokens(written);

    leftOut = [];
    const passed: { draft: Draft; proof: ProvenFact }[] = [];
    for (const draft of written.drafts) {
      const answer = checkFact(draft, passages, names);
      if ("problem" in answer) leftOut.push({ draft, problem: answer.problem });
      else if (round === "first" && hasHardWord(draft)) leftOut.push({ draft, problem: "hardWord" });
      else passed.push({ draft, proof: answer });
    }

    if (passed.length > 0) {
      const facts = passed.map(({ proof }) => proof);
      const compared = await compareFacts(model, prompts.compare, names, facts, stop);
      onTokens(compared);
      passed.forEach(({ draft, proof }, place) => {
        if (compared.isProven[place]) proven.push(proof.fact);
        else leftOut.push({ draft, problem: "notProven" });
      });
    }
    missed = findMissed(passages, names, [...proven, ...leftOut.map(({ draft }) => draft)]);
    if (leftOut.length === 0 && missed.length === 0) break;
  }

  // What our code knows by itself: the limit of WHO and the groups of the law come
  // first, and the job of an additive only when the AI wrote nothing about it.
  const law = readLaw(passages, names);
  const facts = choose([
    ...limitFact(lookup),
    ...law,
    ...proven.filter((fact) => !isInLaw(law, fact)),
    ...additiveFact(lookup),
  ]);
  if (!facts.some(({ kind }) => kind === "WHAT")) return { record: null, leftOut };

  return {
    record: {
      ...describe(wanted, lookup),
      kind: additive ? "ADDITIVE" : "FOOD",
      functionalClasses: additive?.classes ?? [],
      facts,
      lookedIn: lookup.lookedIn,
    },
    leftOut,
  };
}

/** The names, the number and the allergens. They come from our code, never from AI. */
function describe({ name: onLabel, numbers }: Wanted, { names, additive }: Lookup) {
  const isOnlyNumber = !extractInsNumbers(onLabel).rest;
  const official = additive ? sentenceCase(splitBrackets(additive.name)[0]!) : null;
  const own = sentenceCase(onLabel);
  const name = official ?? own;
  const isOther = !isOnlyNumber && nameKey(own) !== nameKey(name);

  // "Steviol glycosides (INS 960)": the group has no number of its own.
  const insNumber = additive ? (additive.ins ?? numbers[0] ?? null) : null;
  // The label says "INS 420", and Codex "420(i)". Both must lead here.
  const shortNumber = numbers.find(
    (number) => insNumber && number !== insNumber && baseNumber(insNumber) === number,
  );
  const aliases = [
    ...(isOnlyNumber ? [] : [onLabel]),
    ...names,
    ...(shortNumber ? [`INS ${shortNumber}`] : []),
  ];
  return {
    name,
    displayName: isOther ? `${name} (${own})` : name,
    aliases: aliases
      .filter((alias) => alias.length <= limits.record.name)
      .slice(0, limits.record.names),
    insNumber,
    isAddedSugar: !additive && isAddedSugarName(onLabel),
    allergens: [...new Set(findAllergenWords([onLabel, name].join(", ")).map(({ group }) => group))],
  };
}

import type { IngredientFact } from "../result";
import { forMentions, mentions, nameKey, splitBrackets } from "./names";
import type { Passage } from "./passage";

/** The groups of people that the law of India names, and how Clara says them. */
const groups: { inLaw: RegExp; who: string; said: RegExp }[] = [
  { inLaw: /\binfants below\D{0,3}12 months\b/i, who: "infants below 12 months", said: /\b(?:infants|babies)\b/i },
  {
    // "children suffering from seizure disorders" are not all children.
    inLaw: /\bchildren\b(?! suffering)/i,
    who: "children",
    said: /\bchildren\b(?=\s*(?:,|and\b|or\b|$))/i,
  },
  { inLaw: /\bchildren suffering from seizure disorders\b/i, who: "children who have fits", said: /\bchildren\b.*\b(?:fits|seizures?)\b/i },
  { inLaw: /\bpregnant\b/i, who: "pregnant women", said: /\bpregnan/i },
  { inLaw: /\blactating\b/i, who: "breastfeeding women", said: /\b(?:breast|lactat|nursing)/i },
  { inLaw: /\bphenylketonurics\b/i, who: "people with PKU, an illness from birth", said: /\b(?:PKU|phenylketon)/i },
  { inLaw: /\bpersons sensitive to caffeine\b/i, who: "people sensitive to caffeine", said: /\bsensitive\b/i },
];

/** "Not recommended for children (if SACCHARINS is added)": the people, and for what. */
const withName =
  /^(not recommended for [^()]{3,200})\((?:if|in case off?)\s+((?:[^()]|\([^()]*\))+?)(?:\s+is added)?\s*\)/i;

/** The words of one warning when it is about this ingredient. */
function readWarning(text: string, at: number, names: string[]): { people: string; quote: string } | null {
  const rest = text.slice(at, at + 400);
  const marked = rest.match(withName);
  if (marked) {
    // "Aspartame-Acesulfame salt" is another additive than "Aspartame".
    const isOurs = splitBrackets(marked[2]!).some((part) =>
      names.some((name) => nameKey(name) === nameKey(part)),
    );
    return isOurs ? { people: marked[1]!, quote: marked[0] } : null;
  }
  const sentence = rest.match(/^[^.”"*(]+\.?/)?.[0].trim() ?? "";
  if (names.some((name) => mentions(forMentions(sentence), name))) {
    return { people: sentence, quote: sentence };
  }
  // "contains added MONOSODIUM GLUTAMATE NOT RECOMMENDED FOR INFANTS"
  const before = text.slice(Math.max(0, at - 80), at);
  const name = names.find((name) => nameKey(before).endsWith(nameKey(name)));
  const from = name ? before.toLowerCase().lastIndexOf(name.toLowerCase()) : -1;
  return from < 0 ? null : { people: sentence, quote: before.slice(from) + sentence };
}

/**
 * The law says for whom a pack must carry "Not recommended for ...". An AI can skip
 * such a sentence, and that must never happen with a warning. So our code reads
 * them, without AI.
 */
export function readLaw(passages: Passage[], names: string[]): IngredientFact[] {
  const found = new Map<string, IngredientFact>();
  for (const { place, text, source } of passages) {
    if (place !== "fssai") continue;
    for (const { index } of text.matchAll(/not recommended for/gi)) {
      const warning = readWarning(text, index, names);
      for (const { inLaw, who } of warning ? groups : []) {
        if (found.has(who) || !inLaw.test(warning!.people)) continue;
        found.set(who, {
          kind: "AVOID",
          who,
          text: "It is not recommended for them.",
          mgPerKg: null,
          quote: warning!.quote,
          source,
        });
      }
    }
  }
  // In the order of the list above, so that the youngest come first.
  return groups.flatMap(({ who }) => found.get(who) ?? []);
}

/** True when the law facts already have what the AI says about the same law. */
export const isInLaw = (law: IngredientFact[], { kind, who, source }: IngredientFact) =>
  kind === "AVOID" &&
  source?.publisher === "FSSAI" &&
  groups.some((group) => group.said.test(who!) && law.some((fact) => fact.who === group.who));

/** The pieces of a warning that our list does not know. Only the tests need it. */
export const unknownGroups = (people: string) =>
  people
    .replace(/not recommended for/gi, "")
    .split(/[;,]|\band\b|\bor\b/i)
    .map((piece) => piece.replace(/\b(?:for|women|mothers)\b|[”"*.]/gi, "").trim())
    .filter((piece) => piece && !groups.some(({ inLaw }) => inLaw.test(piece)));

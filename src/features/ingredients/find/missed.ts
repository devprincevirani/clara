import type { IngredientFact } from "../result";
import { leftOutSign } from "./check-fact";
import { forMentions, mentions } from "./names";
import type { Passage } from "./passage";

/** A sentence of a source that may hold a warning. "sign" is "T1" for the first text. */
export type Missed = { sign: string; sentence: string };

const hasDailyAmount = (sentence: string) =>
  /\d[^.]*\b(?:(?:a|per|each) day|daily)\b/i.test(sentence);

const isImportant = (sentence: string) =>
  hasDailyAmount(sentence) ||
  /\b(?:not recommended|not suitable|laxative|too much|large amounts?|should (?:not|avoid|limit|check|ask|talk))\b/i.test(
    sentence,
  );

/** More would only cost money. */
const most = { sentences: 4, letters: 300 };

/**
 * An AI sometimes skips a sentence, and a shopper would never know. So our code
 * looks for the ones that sound like a warning or a limit, and that no fact quotes.
 */
export function findMissed(
  passages: Passage[],
  names: string[],
  quoted: Pick<IngredientFact, "quote">[],
): Missed[] {
  const pieces = quoted.flatMap(({ quote }) => quote?.split(leftOutSign) ?? []);
  return passages
    .flatMap(({ text, isOnlyAbout }, place) =>
      text
        .split(/(?<=[.!?])\s+/)
        .filter((sentence) => isOnlyAbout || names.some((name) => mentions(forMentions(sentence), name)))
        .filter(isImportant)
        .filter((sentence) => !pieces.some((piece) => sentence.includes(piece) || piece.includes(sentence)))
        .map((sentence) => ({ sign: `T${place + 1}`, sentence: sentence.slice(0, most.letters) })),
    )
    // An amount for a day is the easiest to miss.
    .sort((a, b) => Number(hasDailyAmount(b.sentence)) - Number(hasDailyAmount(a.sentence)))
    .slice(0, most.sentences);
}

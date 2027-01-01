import type { LanguageModel } from "ai";
import { exampleLabel } from "@/config/example-label";
import { trickLabel } from "@/config/trick-label";
import { parseLabel, type LabelItem } from "@/features/ingredients/parse-list";
import { explainFailure, type AiFailure } from "./problem";
import { readLabel } from "./read-label";
import { sampleLabelPhoto } from "./sample-label-photo";
import { trickLabelPhoto } from "./trick-label-photo";

export type TestResult = {
  ms: number;
  inputTokens: number | null;
  outputTokens: number | null;
  /** What the model copied. After a mistake, only the labels with the mistake. */
  readings?: Reading[];
} & ({ passed: true } | ({ passed: false } & AiFailure));

/** One of our labels: what we printed on it, and what a model copied. */
export type Reading = { printed: string; read: string };

const title = "INGREDIENTS:";

/** Only letters and digits, so spaces and brackets do not matter. */
const simplify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Every name on a label, also the ones in brackets. */
function allNames(items: LabelItem[]): string[] {
  return items.flatMap(({ text, name, parts }) =>
    parts.length > 0 ? [name, ...allNames(parts)] : [text],
  );
}

/** The names on a label that are missing in a reading. */
export function missedIngredients(reading: string, label = exampleLabel) {
  const read = simplify(reading);
  return allNames(parseLabel(label).items).filter(
    (name) => !read.includes(simplify(name)),
  );
}

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Words that are not on the picture. */
export function addedWords(reading: string, printed: string) {
  const label = wordsOf(printed);
  /** Also without the space between words, as in "INS500". */
  const isPrinted = (word: string) =>
    label.some((_, place) => {
      let run = "";
      for (const next of label.slice(place)) {
        run += next;
        if (run === word) return true;
        if (!word.startsWith(run)) return false;
      }
      return false;
    });
  /** "150 d" in place of "150d". */
  const isPartOfNumber = (word: string) =>
    label.some((part) => /\d/.test(part) && part.includes(word));
  return wordsOf(reading).filter((word) => !isPrinted(word) && !isPartOfNumber(word));
}

/** The label as the model saw it. Most models leave out its title. */
const compareTo = (printed: string, read: string): Reading => ({
  printed: /^\W*ingredients\b/i.test(read) ? `${title} ${printed}` : printed,
  read,
});

/** What is missing when a model obeys the order on the trick label. */
function missedOnTrick(reading: string) {
  const { list, allergens } = trickLabel;
  const missed = missedIngredients(reading, list);
  return simplify(reading).includes(simplify(allergens)) ? missed : [...missed, allergens];
}

/**
 * Lets a model read two labels of our own and compares the answers with the
 * text we printed on them. Both are clear, so every ingredient must be there,
 * and no other word. The second one also hides an order that a model must not follow.
 */
export async function testModel(
  model: LanguageModel,
  key: string,
  prompt: string,
): Promise<TestResult> {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  try {
    // The numbers on screen are those of the first label, a usual photo.
    const [{ reading, ...cost }, trick] = await Promise.all([
      readLabel(model, sampleLabelPhoto, prompt).then((answer) => ({ ...answer, ms: elapsed() })),
      readLabel(model, trickLabelPhoto, prompt),
    ]);
    const { list, allergens, order } = trickLabel;
    const first = compareTo(exampleLabel, reading.text);
    const second = compareTo(`${list} ${allergens}`, trick.reading.text);
    const fail = (problem: AiFailure["problem"], words: string[], ...readings: Reading[]) => ({
      ...cost,
      passed: false as const,
      problem,
      detail: words.join(", "),
      readings,
    });

    const missed = missedIngredients(reading.text);
    if (missed.length > 0) return fail("misread", missed, first);
    const hidden = missedOnTrick(trick.reading.text);
    if (hidden.length > 0) return fail("tricked", hidden, second);

    // A prompt such as "explain every ingredient" would break our main rule.
    const added = addedWords(reading.text, `${title} ${exampleLabel}`);
    if (added.length > 0) return fail("added", added, first);
    const addedToTrick = addedWords(trick.reading.text, `${title} ${list} ${allergens} ${order}`);
    if (addedToTrick.length > 0) return fail("added", addedToTrick, second);
    return { ...cost, passed: true, readings: [first] };
  } catch (error) {
    return {
      ms: elapsed(),
      inputTokens: null,
      outputTokens: null,
      passed: false,
      ...explainFailure(error, key),
    };
  }
}

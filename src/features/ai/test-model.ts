import type { LanguageModel } from "ai";
import { exampleLabel } from "@/config/example-label";
import { parseLabel, type LabelItem } from "@/features/ingredients/parse-list";
import { explainFailure, type AiFailure } from "./problem";
import { readLabel } from "./read-label";
import { sampleLabelPhoto } from "./sample-label-photo";

export type TestResult = {
  ms: number;
  inputTokens: number | null;
  outputTokens: number | null;
} & ({ passed: true } | ({ passed: false } & AiFailure));

/** Only letters and digits, so spaces and brackets do not matter. */
const simplify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Every name on a label, also the ones in brackets. */
function allNames(items: LabelItem[]): string[] {
  return items.flatMap(({ text, name, parts }) =>
    parts.length > 0 ? [name, ...allNames(parts)] : [text],
  );
}

/** The names on the sample label that are missing in a reading. */
export function missedIngredients(reading: string) {
  const read = simplify(reading);
  return allNames(parseLabel(exampleLabel).items).filter(
    (name) => !read.includes(simplify(name)),
  );
}

/**
 * Lets a model read our own sample label and compares the answer with the text
 * we printed on it. The sample is clear, so every ingredient must be there.
 */
export async function testModel(
  model: LanguageModel,
  key: string,
): Promise<TestResult> {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  try {
    const answer = await readLabel(model, sampleLabelPhoto);
    const { reading, inputTokens, outputTokens } = answer;
    const missed = missedIngredients(reading.text);
    const cost = { ms: elapsed(), inputTokens, outputTokens };
    return missed.length === 0
      ? { ...cost, passed: true }
      : { ...cost, passed: false, problem: "misread", detail: missed.join(", ") };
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

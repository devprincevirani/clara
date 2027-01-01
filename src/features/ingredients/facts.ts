import type { FactKind, IngredientDetails } from "./result";

type WithFacts = Pick<IngredientDetails, "facts">;

export const factsOf = ({ facts }: WithFacts, kind: FactKind) =>
  facts.filter((fact) => fact.kind === kind);

export const factText = (record: WithFacts, kind: FactKind) =>
  factsOf(record, kind)[0]?.text ?? null;

/** A daily limit alone is no warning, because most additives have one. */
export const hasWarning = ({ facts }: WithFacts) =>
  facts.some(({ kind }) => kind === "AVOID" || kind === "EFFECT");

/** The three texts that a person writes in the form, and how we store them. */
const written = [
  ["explanation", "WHAT"],
  ["purpose", "WHY"],
  ["caution", "CAUTION"],
] as const;

type WrittenTexts = { explanation: string; purpose: string | null; caution: string | null };

/** The text is null when the person left the field empty. */
export const toFacts = (texts: WrittenTexts) =>
  written.map(([field, kind]) => ({ kind, text: texts[field] }));

export const toTexts = (record: WithFacts): WrittenTexts => ({
  explanation: factText(record, "WHAT") ?? "",
  purpose: factText(record, "WHY"),
  caution: factText(record, "CAUTION"),
});

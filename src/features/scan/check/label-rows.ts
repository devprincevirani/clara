import { parseLabel } from "@/features/ingredients/parse-list";
import type { PhotoNotes } from "../label-store";

/** The list as separate lines that can be corrected one by one. */
export type LabelRows = { ingredients: string[]; statements: string[] };

const tidy = (row: string) =>
  row.replace(/\s+/g, " ").replace(/^[\s,;.]+|[\s,;.]+$/g, "");

/** A forgotten bracket would swallow the ingredients that come after it. */
function closeBrackets(row: string) {
  const open = (row.match(/[([{]/g) ?? []).length;
  const closed = (row.match(/[)\]}]/g) ?? []).length;
  return row + ")".repeat(Math.max(0, open - closed));
}

export function toRows(text: string): LabelRows {
  const { items, statements } = parseLabel(text);
  return {
    ingredients: items.map((item) => tidy(item.text)),
    statements: statements.map((statement) => tidy(statement.text)),
  };
}

export function fromRows({ ingredients, statements }: LabelRows): string {
  const list = ingredients.map(tidy).filter(Boolean).map(closeBrackets).join(", ");
  const lines = statements
    .map(tidy)
    .filter(Boolean)
    .map(closeBrackets)
    // "wheat, milk" alone would count as two more ingredients.
    .map((line) =>
      parseLabel(line).statements.length > 0 ? line : `Contains ${line}`,
    );
  return [list, ...lines].filter(Boolean).map((part) => `${part}.`).join(" ");
}

const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** True when the AI was not sure about a word in this row. */
export function isUnclear(row: string, unclear: string[]) {
  if (row.includes("?")) return true;
  const simple = simplify(row);
  return unclear.some((word) => simplify(word) && simple.includes(simplify(word)));
}

/**
 * True when a person must look at the list before we explain it: a word was
 * hard to read, or a part is missing. Otherwise the result comes at once.
 */
export function needsCheck(
  text: string,
  { unclear, cutOff }: Pick<PhotoNotes, "unclear" | "cutOff">,
) {
  const { ingredients, statements } = toRows(text);
  return (
    cutOff ||
    unclear.length > 0 ||
    [...ingredients, ...statements].some((row) => isUnclear(row, []))
  );
}

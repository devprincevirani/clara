import { limits } from "@/config/limits";
import { allItems } from "./build-result";
import type { MatchedLabel } from "./match";
import { extractInsNumbers } from "./ins-number";
import { normalizeName } from "./normalize";

/** A name that is not in our records. */
export type UnknownName = {
  normalized: string;
  /** As on the label. */
  sample: string;
  /** The INS numbers that stand with it, as in "Sorbitol (INS 420)". */
  numbers: string[];
};

/**
 * Names worth adding to the to-do list. Anything that does not look like an
 * ingredient is left out, because people may paste private text by mistake.
 */
export function unknownNames(label: MatchedLabel): UnknownName[] {
  const names = new Map<string, UnknownName>();

  for (const { match, name, text } of allItems(label.items)) {
    const normalized = normalizeName(name);
    const looksLikeIngredient =
      name.length <= 80 && /\p{L}{2}/u.test(name) && !/@|\/\/|\d{5}/.test(name);
    if (match.status === "unknown" && looksLikeIngredient) {
      const numbers = extractInsNumbers(text.replace(/[()[\]]/g, " ")).numbers;
      names.set(normalized, {
        normalized,
        sample: name,
        numbers: numbers.map(({ number }) => number),
      });
    }
  }
  return [...names.values()].slice(0, limits.unknownPerLabel);
}

import { limits } from "@/config/limits";
import { allItems } from "./build-result";
import type { MatchedLabel } from "./match";
import { normalizeName } from "./normalize";

/**
 * Names worth adding to the to-do list. Anything that does not look like an
 * ingredient is left out, because people may paste private text by mistake.
 */
export function unknownNames(label: MatchedLabel) {
  const names = new Map<string, string>();

  for (const { match, name } of allItems(label.items)) {
    const normalized = normalizeName(name);
    const looksLikeIngredient =
      name.length <= 80 && /\p{L}{2}/u.test(name) && !/@|\/\/|\d{5}/.test(name);
    if (match.status === "unknown" && looksLikeIngredient) {
      names.set(normalized, name);
    }
  }
  return [...names]
    .slice(0, limits.unknownPerLabel)
    .map(([normalized, sample]) => ({ normalized, sample }));
}

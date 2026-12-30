import { findAllergenWords } from "./allergen-words";
import { findClassHeading } from "./class-heading";

/** Words such as "Tastemaker" in "Tastemaker: Salt, Sugar". */
const title = String.raw`\p{Lu}[\p{L} &'\-]{1,30}?`;

const newPart = new RegExp(String.raw`(?:\.\s*|\n\s*)(?=${title}\s*:)`, "gu");
const leadingTitle = new RegExp(String.raw`^(${title})\s*:\s*(?=\S)`, "u");

/** Some packs have two lists, for example "Noodles: ... Tastemaker: ...". */
export function splitParts(list: string) {
  return list.replace(newPart, ", ");
}

/**
 * Takes the title of a part off a name. It stays when it is the job of an
 * additive ("Colour: Caramel") or when it names an allergen itself.
 */
export function withoutPartTitle(name: string) {
  const found = leadingTitle.exec(name);
  if (!found || findClassHeading(found[1]!) || findAllergenWords(found[1]!).length) {
    return name;
  }
  return name.slice(found[0].length);
}

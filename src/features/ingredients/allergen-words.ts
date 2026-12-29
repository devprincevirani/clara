import { allergenWords } from "@/config/allergens";
import { AllergenGroup } from "@/generated/prisma/enums";
import { normalizeName } from "./normalize";

export type AllergenWord = { group: AllergenGroup; word: string };

/**
 * Finds words that name an allergen, for example "wheat" in "Wheat bran".
 * It works without a database record, so an unknown ingredient can still
 * raise an allergen notice.
 */
export function findAllergenWords(text: string): AllergenWord[] {
  // "Gluten free" must not raise a notice for gluten.
  const label = ` ${normalizeName(text)} `.replace(/ \p{L}+ free(?= )/gu, " ");

  return Object.values(AllergenGroup).flatMap((group) => {
    const { anywhere, whole, except } = allergenWords[group];
    const rest = except.reduce(
      (current, phrase) => current.replaceAll(` ${phrase} `, " "),
      label,
    );
    const word =
      anywhere.find((name) => rest.includes(name)) ??
      whole.find(
        (name) => rest.includes(` ${name} `) || rest.includes(` ${name}s `),
      );
    return word ? [{ group, word }] : [];
  });
}

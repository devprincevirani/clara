/**
 * Turns a name into one standard form, so that "Soya-Lecithin " and
 * "soya lecithin" are the same.
 *
 * Only Latin accents are removed. Hindi and Gujarati vowel signs are part of
 * the word and must stay.
 */
export function normalizeName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

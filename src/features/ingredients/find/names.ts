import { normalizeName } from "../normalize";

/** "milks" and "milk", but not "glass" and "glas". */
const single = (word: string) =>
  word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;

const words = (name: string) =>
  // The letter in "Monosodium L-glutamate" is chemistry that labels leave out.
  normalizeName(name.replace(/(?<![\p{L}\p{N}])(?:dl|d|l)-(?=\p{L})/giu, ""))
    .replaceAll("sulph", "sulf")
    .split(" ")
    .filter(Boolean)
    .map(single);

/**
 * Different spellings of one name give the same key, for example "Mono- and
 * di-glycerides" and "Mono and diglyceride".
 */
export const nameKey = (name: string) => words(name).join("");

/** Every word of one name is in the other, as in "Ribonucleotides" and "Disodium 5'-ribonucleotides". */
export function sharesAllWords(a: string, b: string) {
  const [one, two] = [a, b].map((name) => words(name).filter((word) => word.length > 3));
  const inside = (small: string[], large: string[]) =>
    small.length > 0 && small.every((word) => large.includes(word));
  return inside(one!, two!) || inside(two!, one!);
}

/** The text in the form that "mentions" compares. Make it once for a long text. */
export const forMentions = (text: string) => ` ${words(text).join(" ")} `;

/** True when the text has this name as whole words. */
export const mentions = (prepared: string, name: string) => {
  const wanted = words(name).join(" ");
  return wanted.length > 2 && prepared.includes(` ${wanted} `);
};

/** "STEVIOL GLYCOSIDES" becomes "Steviol glycosides". Other names keep their letters. */
export function sentenceCase(name: string) {
  const text = name === name.toUpperCase() && name.length > 4 ? name.toLowerCase() : name;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Sucralose (Trichlorogalactosucrose)" has two names. */
export function splitBrackets(name: string) {
  const inside = [...name.matchAll(/\(([^()]+)\)/g)].map((match) => match[1]!.trim());
  const outside = name.replace(/\s*\([^()]*\)/g, "").trim();
  return [outside, ...inside].filter(Boolean);
}

/** The number without its ending: "420(i)" and "960a" belong to 420 and 960. */
export const baseNumber = (ins: string) => ins.match(/^\d+/)?.[0] ?? ins;

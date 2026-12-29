import { findClassHeading } from "./class-heading";

/** Digits, sometimes a letter, sometimes a small roman number: 500(ii), 150d. */
const digits = String.raw`(\d{3,4})(?:\s?([a-g]))?(?:\s*\(\s*([ivx]+)\s*\))?`;
/** A number with a letter or a roman number behind it. */
const withEnding = new RegExp(
  String.raw`(?<![\d.,])(?=\d{3,4}(?:[a-f](?![a-z\d])|\s*\(\s*[ivx]+\s*\)))` +
    String.raw`(\d{3,4})([a-f])?(?:\s*\(\s*([ivx]+)\s*\))?`,
  "gi",
);
const notAnAmount = String.raw`(?![a-z\d])(?!\s*(?:mg|mcg|g|kg|ml|l|iu|kcal|%)\b)`;

const withPrefix = new RegExp(
  String.raw`(?<!vitamin\s)\b(?:ins|e)(?:\s*no\.?)?[\s\-:.]*${digits}${notAnAmount}`,
  "gi",
);
const withoutPrefix = new RegExp(String.raw`(?<![\d.,])${digits}${notAnAmount}`, "gi");

export type InsNumber = {
  /** The standard form used in the database, for example "500(ii)". */
  number: string;
  /** Exactly as on the label, for example "INS 500 (ii)". */
  text: string;
};

function toInsNumber(match: RegExpMatchArray): InsNumber {
  const [text, base = "", letter = "", roman] = match;
  return {
    number: `${base}${letter}${roman ? `(${roman})` : ""}`.toLowerCase(),
    text: text.trim(),
  };
}

/**
 * Takes the additive numbers out of a name.
 *
 * "INS" or "E" in front always marks a number, and so does a letter or roman
 * number behind it, as in "Caramel 150d". A plain number counts only when
 * nothing else is left, as in "471", or when a class is left, as in
 * "Colour 102". This keeps "Omega 369 oil" and "100 g" out.
 */
export function extractInsNumbers(name: string) {
  const numbers: InsNumber[] = [];
  const take = (pattern: RegExp, text: string) =>
    text.replace(pattern, (...args) => {
      numbers.push(toInsNumber(args.slice(0, 4) as unknown as RegExpMatchArray));
      return " ";
    });
  const tidy = (text: string) =>
    text
      .replace(/^(?:[\s,&/+:\-.]|\band\b)+|(?:[\s,&/+:\-.]|\band\b)+$/gi, "")
      .replace(/\s+/g, " ");

  const rest = take(withEnding, take(withPrefix, name));
  const found = [...numbers];

  const restWithoutBare = tidy(take(withoutPrefix, rest));
  if (!restWithoutBare || findClassHeading(restWithoutBare)) {
    return { rest: restWithoutBare, numbers };
  }
  return { rest: tidy(rest), numbers: found };
}

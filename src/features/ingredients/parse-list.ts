import { splitParts, withoutPartTitle } from "./part-titles";

/** One ingredient as the label writes it. */
export type LabelItem = {
  /** Exactly as on the label, with brackets and amounts. */
  text: string;
  /** The words outside the brackets, without amounts. */
  name: string;
  percent: number | null;
  /** What stands in brackets after the name. */
  parts: LabelItem[];
};

/** A sentence such as "Contains wheat and milk". */
export type LabelStatement = {
  kind: "contains" | "may-contain" | "does-not-contain";
  text: string;
};

export type ParsedLabel = { items: LabelItem[]; statements: LabelStatement[] };

const openers = "([{";
const closers = ")]}";

// The bracket in "500(ii)" belongs to the number. These two characters stand
// in for it while the text is split, and are changed back at the end.
const HELD_OPEN = "\uE000";
const HELD_CLOSE = "\uE001";

const holdNumbers = (text: string) =>
  text.replace(
    /(\d{3,4}\s?[a-g]?)\s*\(\s*([ivx]+)\s*\)/gi,
    `$1${HELD_OPEN}$2${HELD_CLOSE}`,
  );
const releaseNumbers = (text: string) =>
  text.replaceAll(HELD_OPEN, "(").replaceAll(HELD_CLOSE, ")");

/** Splits on commas and semicolons that are not inside brackets. */
function splitList(text: string): string[] {
  const pieces: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (openers.includes(char)) depth++;
    else if (closers.includes(char)) depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === "," || char === ";")) {
      const insideNumber =
        char === "," && /\d/.test(text[i - 1] ?? "") && /\d/.test(text[i + 1] ?? "");
      // "1,5" is an amount, but "330,331" is two additives.
      if (insideNumber && !/\d{3}$/.test(text.slice(start, i))) continue;
      pieces.push(text.slice(start, i));
      start = i + 1;
    }
  }
  pieces.push(text.slice(start));
  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

/** Separates the words outside the brackets from what is inside them. */
function splitBrackets(text: string) {
  let outside = "";
  const inside: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (openers.includes(char)) {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (closers.includes(char)) {
      if (depth === 1) inside.push(text.slice(start, i));
      depth = Math.max(0, depth - 1);
    } else if (depth === 0) {
      outside += char;
    }
  }
  // A missing closing bracket must not make ingredients disappear.
  if (depth > 0) inside.push(text.slice(start));
  return { outside, inside };
}

const percentPattern =
  /(?:\b(?:min(?:imum)?|max(?:imum)?)\.?\s*)?(\d+(?:[.,]\d+)?)\s*%/i;

function readPercent(text: string): number | null {
  const amount = percentPattern.exec(text)?.[1];
  return amount ? Number(amount.replace(",", ".")) : null;
}

/** No real label goes deeper. The limit stops input made to break the app. */
const deepestBrackets = 6;

function readItem(text: string, depth = 0): LabelItem | null {
  const { outside, inside } =
    depth < deepestBrackets
      ? splitBrackets(text)
      : { outside: text.replace(/[()[\]{}]/g, " "), inside: [] };
  const isAmount = (part: string) =>
    percentPattern.test(part) && !part.replace(percentPattern, "").trim();

  const words = releaseNumbers(outside.replace(percentPattern, " "))
    .replace(/\s+/g, " ")
    .replace(/^[\s.:*•\-–]+|[\s.:*•\-–]+$/g, "");
  const name = depth === 0 ? withoutPartTitle(words) : words;
  const parts = inside
    .filter((part) => !isAmount(part))
    .map((part) => part.replace(/^\s*contains?\b[\s:]*/i, ""))
    .flatMap(splitList)
    .flatMap((part) => readItem(part, depth + 1) ?? []);

  // Brackets without a name in front are a list of their own.
  if (!name && parts.length === 1) return parts[0]!;
  if (!name && parts.length === 0) return null;

  return {
    text: releaseNumbers(text).trim(),
    name,
    percent:
      readPercent(outside) ??
      readPercent(inside.find((part) => isAmount(part)) ?? ""),
    parts,
  };
}

/**
 * "Contains...", "May contain...", "Made in a facility that...", or a heading
 * such as "Allergen information:". The words end up in one of two groups.
 */
const statementStart =
  /(?:\ballerg(?:en|y|ens|ies)\b[^.;:]{0,24}[:\-–]?\s*)?\b(does not contain|contains? no|may contains?|contains?|(?:processed|manufactured|made|packed|produced) (?:in|on) (?:an?|the same|shared))\b|\b(allergens?(?: [a-z]+)?\s*:)/gi;

/** Finds sentences such as "May contain nuts" and takes them out of the list. */
function takeStatements(text: string) {
  // Hide text in brackets, so "Chocolate (contains milk)" stays together.
  let depth = 0;
  const visible = [...text]
    .map((char) => {
      if (openers.includes(char)) depth++;
      const hidden = depth > 0;
      if (closers.includes(char)) depth = Math.max(0, depth - 1);
      return hidden ? "_".repeat(char.length) : char;
    })
    .join("");

  const statements: LabelStatement[] = [];
  let list = "";
  let position = 0;

  for (const match of visible.matchAll(statementStart)) {
    if (match.index < position) continue;
    const after = visible.slice(match.index + match[0].length);
    const next = after.search(new RegExp(statementStart.source, "i"));
    const stop = after.search(/\.(?=\s|$)|\n/);
    const ends = [next, stop].filter((index) => index >= 0);
    const length = ends.length ? Math.min(...ends) : after.length;
    const end = match.index + match[0].length + length;

    const phrase = (match[1] ?? "contains").toLowerCase();
    statements.push({
      kind: /not|no$/.test(phrase)
        ? "does-not-contain"
        : /^contains?$/.test(phrase)
          ? "contains"
          : "may-contain",
      text: releaseNumbers(text.slice(match.index, end))
        .replace(/\s+/g, " ")
        .replace(/[\s,;.]+$/, ""),
    });
    list += `${text.slice(position, match.index)}, `;
    position = end + (visible[end] === "." ? 1 : 0);
  }
  return { list: list + text.slice(position), statements };
}

/** Reads the text of an ingredient list, as typed or as read from a photo. */
export function parseLabel(input: string): ParsedLabel {
  const text = holdNumbers(
    input
      .replace(/\r\n?/g, "\n")
      .replace(/^\s*(?:list of )?ingredients?\b\s*[:\-–]?\s*/i, ""),
  );
  const { list, statements } = takeStatements(text);

  // With commas, a new line only means that the pack was narrow. Without
  // commas, each line is one ingredient.
  const hasCommas = /[,;]/.test(text);
  const items = splitList(
    splitParts(list).replace(/\s*\n\s*/g, hasCommas ? " " : ", "),
  );

  return { items: items.flatMap((item) => readItem(item) ?? []), statements };
}

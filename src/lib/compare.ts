export type Part = { text: string; kind: "same" | "missing" | "added" };

/** The same word in another spelling, for example with a comma behind it. */
const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || text;

/**
 * Compares two lists and keeps their order. "missing" is only in the first one,
 * "added" only in the second one. The words of the second one are shown.
 */
function compare(first: string[], second: string[]): Part[] {
  const a = first.map(simplify);
  const b = second.map(simplify);
  // longest[i][j]: how much the rest of both lists has in common from there on.
  const longest = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      longest[i]![j] =
        a[i] === b[j]
          ? longest[i + 1]![j + 1]! + 1
          : Math.max(longest[i + 1]![j]!, longest[i]![j + 1]!);
    }
  }

  const parts: Part[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      parts.push({ text: second[j]!, kind: "same" });
      i++;
      j++;
    } else if (i < a.length && (j === b.length || longest[i + 1]![j]! >= longest[i]![j + 1]!)) {
      parts.push({ text: first[i++]!, kind: "missing" });
    } else {
      parts.push({ text: second[j++]!, kind: "added" });
    }
  }
  return parts;
}

/** Compares two texts word by word. Words of one kind behind each other are one part. */
export function compareWords(first: string, second: string): Part[] {
  const words = (text: string) => text.split(/\s+/).filter(Boolean);
  const parts: Part[] = [];
  for (const { text, kind } of compare(words(first), words(second))) {
    const last = parts.at(-1);
    if (last?.kind === kind) last.text += ` ${text}`;
    else parts.push({ text, kind });
  }
  return parts;
}

/** The lines that are only in one of two texts. */
export function compareLines(first: string, second: string): Part[] {
  const lines = (text: string) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  return compare(lines(first), lines(second)).filter(({ kind }) => kind !== "same");
}

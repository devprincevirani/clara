/** How wide a letter of our heavy, narrow headline font is, in "em". */
function letterWidth(letter: string) {
  if (/[mwMW]/.test(letter)) return 0.66;
  if (/[iljtfrI1 .,:;'()[\]\-]/.test(letter)) return 0.24;
  return /[A-Z&%]/.test(letter) ? 0.46 : 0.41;
}

const widthOf = (text: string) =>
  [...text.trim()].reduce((width, letter) => width + letterWidth(letter), 0);

/** How many lines a text needs when a line may be this wide. */
function linesNeeded(parts: string[], width: number) {
  let lines = 1;
  let line = "";
  for (const part of parts) {
    if (line && widthOf(line + part) > width) {
      lines++;
      line = "";
    }
    line += part;
  }
  return lines;
}

/**
 * How wide the longest line is when a text stands in one line, in two lines,
 * and so on. The style sheet turns this into the largest letters that fit, so
 * the first picture already has the right size. An estimate, a little too wide.
 */
export function lineWidths(text: string, most = 8): number[] {
  // The browser may break after a space or a hyphen.
  const parts = text.split(/(?<=[\s-])/);
  const possible = parts
    .flatMap((_, from) =>
      parts.slice(from).map((_, count) => widthOf(parts.slice(from, from + count + 1).join(""))),
    )
    .sort((a, b) => a - b);
  const longestPart = Math.max(...parts.map(widthOf));

  return Array.from({ length: most }, (_, index) => {
    const width = possible.find(
      (one) => one >= longestPart && linesNeeded(parts, one) <= index + 1,
    );
    return width ?? widthOf(text);
  });
}

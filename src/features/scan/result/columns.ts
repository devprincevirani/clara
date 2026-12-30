/**
 * How many tiles stand side by side. Up to "line" tiles share one row. More
 * than that need several rows, and then no row has more than "most".
 */
const screens = [
  { line: 2, most: 2 },
  { line: 3, most: 3 },
  { line: 4, most: 4 },
  { line: 7, most: 6 },
  { line: 9, most: 7 },
  { line: 10, most: 8 },
  { line: 12, most: 10 },
];

/**
 * The columns for each screen width in wall.module.css, from the smallest to
 * the widest. All tiles are equally large, because their size must not suggest
 * an amount. The rows are as even as possible.
 */
export function columnsFor(count: number) {
  return screens.map(({ line, most }) =>
    count <= line ? Math.max(count, 1) : Math.ceil(count / Math.ceil(count / most)),
  );
}

/** From which screen width on all tiles stand in one row. */
export const oneRowFrom = (count: number) =>
  screens.findIndex(({ line }) => count <= line);

/**
 * How many columns a wall of tiles gets, so that its last row is full or
 * nearly full. "wide" is how much wider than high the wall may be.
 */
export function columnsFor(count: number, most: number, wide = 1.2) {
  if (count <= 1) return 1;
  const ideal = Math.min(most, Math.max(2, Math.round(Math.sqrt(count * wide))));
  const empty = (columns: number) => (columns - (count % columns)) % columns;
  return [ideal, ideal + 1, ideal - 1]
    .filter((columns) => columns >= 2 && columns <= most)
    .reduce((best, columns) => (empty(columns) < empty(best) ? columns : best));
}

/** One place is free at the end of the last row. */
export const hasGap = (count: number, columns: number) =>
  columns > 1 && count % columns === columns - 1;

/** Mixes two lists evenly, and keeps the order inside each of them. */
export function spread<T>(first: T[], second: T[]): T[] {
  const place = (list: T[]) =>
    list.map((item, index) => ({ item, at: (index + 0.5) / list.length }));
  return [...place(first), ...place(second)]
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}

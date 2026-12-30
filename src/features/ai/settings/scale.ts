const steps = 4;

/**
 * One scale for a row of bars: 4 equal steps of a round number, so that the
 * largest value just fits. "smallest" is the smallest step that makes sense.
 */
export function scaleFor(values: number[], smallest: number) {
  const needed = Math.max(...values, 0) / steps;
  const power = 10 ** Math.floor(Math.log10(Math.max(needed, smallest)));
  const step = [1, 2, 5, 10]
    .map((round) => round * power)
    .find((candidate) => candidate >= smallest && candidate >= needed);

  const size = step ?? smallest;
  return {
    max: size * steps,
    ticks: Array.from({ length: steps + 1 }, (_, place) => place * size),
  };
}

export type Scale = ReturnType<typeof scaleFor>;

/** Seconds with one digit. A test that took no time at all does not exist. */
export function toSeconds(ms: number) {
  return Math.max(0.1, Math.round(ms / 100) / 10);
}

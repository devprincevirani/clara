import { describe, expect, it } from "vitest";
import { scaleFor, toSeconds } from "@/features/ai/settings/scale";

describe("the scale of the bars", () => {
  it.each([
    [[2.1, 3.4], 0.5, 4],
    [[1600, 1810], 100, 2000],
    [[1260], 100, 2000],
    [[2000], 100, 2000],
    [[2001], 100, 4000],
    [[7.9], 0.5, 8],
    [[29], 0.5, 40],
    [[13_400, 900], 100, 20_000],
    // Very small values do not get a scale that looks more exact than it is.
    [[0.1], 0.5, 2],
    [[60], 100, 400],
    [[], 100, 400],
  ])("fits %j", (values, smallest, max) => {
    expect(scaleFor(values, smallest).max).toBeCloseTo(max);
  });

  it("starts at zero and has equal steps", () => {
    expect(scaleFor([1810], 100).ticks).toEqual([0, 500, 1000, 1500, 2000]);
  });
});

it("shows the time in seconds with one digit", () => {
  expect(toSeconds(2140)).toBe(2.1);
  expect(toSeconds(29_960)).toBe(30);
  expect(toSeconds(3)).toBe(0.1);
});

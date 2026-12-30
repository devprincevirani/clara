import { describe, expect, it } from "vitest";
import { columnsFor, hasGap, spread } from "@/features/staff/wall-layout";

describe("the wall of records", () => {
  it.each([
    [20, 5],
    [12, 4],
    [8, 4],
    [6, 3],
    [2, 2],
    [1, 1],
  ])("fills every row with %i records", (count, columns) => {
    expect(columnsFor(count, 5)).toBe(columns);
    expect(count % columns).toBe(0);
  });

  it("never gets more columns than there is room for", () => {
    for (let count = 1; count <= 200; count++) {
      expect(columnsFor(count, 5)).toBeLessThanOrEqual(5);
      expect(columnsFor(count, 3)).toBeLessThanOrEqual(3);
    }
  });

  it("knows when one place stays free", () => {
    expect(hasGap(20, 3)).toBe(true);
    expect(hasGap(20, 5)).toBe(false);
    expect(hasGap(19, 3)).toBe(false);
  });

  it("mixes photos and words evenly and loses none", () => {
    expect(spread(["a", "b", "c", "d"], ["1", "2"])).toEqual(["a", "1", "b", "c", "2", "d"]);
    expect(spread([], ["1"])).toEqual(["1"]);
    expect(spread(["a"], [])).toEqual(["a"]);
  });
});

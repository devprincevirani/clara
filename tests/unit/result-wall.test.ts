import { describe, expect, it } from "vitest";
import { columnsFor, oneRowFrom } from "@/features/scan/result/columns";

const counts = Array.from({ length: 60 }, (_, index) => index + 1);

describe("the wall of ingredients", () => {
  it("shows a short label in one row on a wide screen", () => {
    expect(columnsFor(9)[4]).toBe(9);
    expect(oneRowFrom(9)).toBe(4);
    expect(oneRowFrom(1)).toBe(0);
    expect(oneRowFrom(40)).toBe(-1);
  });

  it("never needs more columns than there are ingredients", () => {
    for (const count of counts) {
      for (const columns of columnsFor(count)) {
        expect(columns).toBeGreaterThanOrEqual(1);
        expect(columns).toBeLessThanOrEqual(count);
      }
    }
  });

  it("gets no fewer columns on a wider screen", () => {
    for (const count of counts) {
      const columns = columnsFor(count);
      expect(columns).toEqual(columns.toSorted((a, b) => a - b));
    }
  });
});

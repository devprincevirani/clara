import { describe, expect, it } from "vitest";
import { reviewOrder } from "@/features/staff/records/review-order";

const record = (slug: string, isChecked = false) => ({
  slug,
  status: isChecked ? ("VERIFIED" as const) : ("UNVERIFIED" as const),
});

describe("reviewOrder", () => {
  const records = [record("a"), record("b", true), record("c"), record("d"), record("e", true)];

  it("skips checked records and counts them", () => {
    expect(reviewOrder(records, "a")).toMatchObject({
      next: "c",
      previous: "d",
      checked: 2,
      total: 5,
    });
  });

  it("goes on with the first record after the last one", () => {
    expect(reviewOrder(records, "d")).toMatchObject({ next: "a", previous: "c" });
    expect(reviewOrder(records, "e")).toMatchObject({ next: "a", previous: "d" });
  });

  it("never offers the record itself", () => {
    expect(reviewOrder([record("a"), record("b", true)], "a")).toMatchObject({
      next: null,
      previous: null,
    });
  });

  it("has nothing left when every record is checked", () => {
    const { waiting, checked, total } = reviewOrder([record("a", true), record("b", true)], "a");
    expect(waiting).toEqual([]);
    expect(checked).toBe(total);
  });
});

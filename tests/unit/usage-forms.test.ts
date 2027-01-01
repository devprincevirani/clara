import { describe, expect, it } from "vitest";
import { limitsInput, priceInput } from "@/features/staff/usage/form-input";
import { dollars, priceText } from "@/features/staff/usage/money";

const show = (value: number) => new Intl.NumberFormat("en", dollars(value)).format(value);

describe("money", () => {
  it("never shows a small sum as nothing", () => {
    expect(show(0.0007)).toBe("$0.0007");
    expect(show(0.000734)).toBe("$0.00073");
    expect(show(0.0346)).toBe("$0.035");
  });

  it("shows other sums with cents", () => {
    expect([0, 0.174, 1.654, 1234.5].map(show)).toEqual(["$0.00", "$0.17", "$1.65", "$1,234.50"]);
  });

  it("writes a price into a form without losing digits", () => {
    expect([0, 0.3, 2.5, 0.075, 15].map(priceText)).toEqual(["0.00", "0.30", "2.50", "0.075", "15.00"]);
  });
});

const limits = (photosPerVisitor: string, photosPerDay: string) =>
  limitsInput.safeParse({ photosPerVisitor, photosPerDay });

describe("the limits that an admin types", () => {
  it("takes whole numbers in every usual way of writing", () => {
    expect(limits(" 20 ", "1,00,000").data).toEqual({ photosPerVisitor: 20, photosPerDay: 100_000 });
    // 0 switches photos off.
    expect(limits("500", "0").data).toEqual({ photosPerVisitor: 500, photosPerDay: 0 });
  });

  it.each([
    ["0", "300"],
    ["501", "300"],
    ["2.5", "300"],
    ["-1", "300"],
    ["", "300"],
    ["20", "100001"],
    ["20", "many"],
    ["20", ""],
  ])("refuses %j and %j", (visitor, site) => {
    expect(limits(visitor, site).success).toBe(false);
  });
});

describe("the price that an admin types", () => {
  it("takes dollars with and without the sign", () => {
    expect(priceInput.parse({ input: "$0.075", output: " 2.50 " })).toEqual({ input: 0.075, output: 2.5 });
    expect(priceInput.parse({ input: "0", output: ".5" })).toEqual({ input: 0, output: 0.5 });
  });

  it.each(["", "0,3", "free", "-1", "10001", "1e3", "."])("refuses %j", (price) => {
    expect(priceInput.safeParse({ input: price, output: "1" }).success).toBe(false);
  });
});

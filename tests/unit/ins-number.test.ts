import { describe, expect, it } from "vitest";
import { extractInsNumbers } from "@/features/ingredients/ins-number";

const read = (text: string) => {
  const { rest, numbers } = extractInsNumbers(text);
  return { rest, numbers: numbers.map(({ number }) => number) };
};

describe("extractInsNumbers", () => {
  it.each([
    "INS 211", "INS211", "INS-211", "ins no. 211", "INS: 211",
    "E211", "E 211", "e-211", "211",
  ])("reads %j as 211", (text) => {
    expect(read(text)).toEqual({ rest: "", numbers: ["211"] });
  });

  it.each([
    ["INS 500(ii)", "500(ii)"],
    ["INS 500 ( II )", "500(ii)"],
    ["500(ii)", "500(ii)"],
    ["E 150 d", "150d"],
    ["INS 150D", "150d"],
  ])("reads %j as %j", (text, number) => {
    expect(read(text)).toEqual({ rest: "", numbers: [number] });
  });

  it.each([
    ["Preservative E211", "Preservative", ["211"]],
    ["Colour 102", "Colour", ["102"]],
    ["Permitted synthetic food colour 102", "Permitted synthetic food colour", ["102"]],
    ["Flavour enhancers 627 & 631", "Flavour enhancers", ["627", "631"]],
    ["INS 412 and INS 415", "", ["412", "415"]],
    ["INS 330 Citric acid", "Citric acid", ["330"]],
    ["Caramel 150d", "Caramel", ["150d"]],
  ])("splits %j", (text, rest, numbers) => {
    expect(read(text)).toEqual({ rest, numbers });
  });

  it.each([
    "Omega 369 oil", "Vitamin E 330 mg", "Vitamin B12", "Sugar 100 g",
    "Milk 250 ml", "Sodium 2000 mg", "Oil 369 (fish)",
  ])("finds no number in %j", (text) => {
    expect(read(text)).toEqual({ rest: text, numbers: [] });
  });
});

import { describe, expect, it } from "vitest";
import { isAddedSugarName } from "@/config/added-sugars";
import {
  baseNumber,
  forMentions,
  mentions,
  nameKey,
  sentenceCase,
  sharesAllWords,
  splitBrackets,
} from "@/features/ingredients/find/names";

describe("nameKey", () => {
  it.each([
    ["Mono- and di-glycerides", "Mono and diglyceride"],
    ["Monosodium L-glutamate", "monosodium glutamate"],
    ["Sulphur dioxide", "Sulfur dioxide"],
    ["Milk solids", "MILK SOLID"],
  ])("%s is the same as %s", (a, b) => expect(nameKey(a)).toBe(nameKey(b)));

  it.each([
    ["Sodium carbonate", "Sodium hydrogen carbonate"],
    ["Sorbitol", "Sorbitol syrup"],
    ["Sorbate", "Sorbitol"],
  ])("%s is not %s", (a, b) => expect(nameKey(a)).not.toBe(nameKey(b)));
});

it("compares the words of two names", () => {
  expect(sharesAllWords("Ribonucleotides", "Disodium 5'-ribonucleotides")).toBe(true);
  expect(sharesAllWords("Garlic powder", "Sucralose")).toBe(false);
  // Short words alone prove nothing.
  expect(sharesAllWords("Red", "Red 2G")).toBe(false);
});

it("finds a name only as whole words", () => {
  const text = forMentions("Whey powders are milk products. Use of Caffeine.");
  expect(mentions(text, "whey powder")).toBe(true);
  expect(mentions(text, "caffeine")).toBe(true);
  expect(mentions(text, "milk product")).toBe(true);
  expect(mentions(text, "ilk")).toBe(false);
  expect(mentions(text, "")).toBe(false);
});

it("writes and splits names", () => {
  expect(sentenceCase("STEVIOL GLYCOSIDES")).toBe("Steviol glycosides");
  expect(sentenceCase("EDTA")).toBe("EDTA");
  expect(splitBrackets("Sucralose (Trichlorogalactosucrose)")).toEqual([
    "Sucralose",
    "Trichlorogalactosucrose",
  ]);
  expect([baseNumber("420(i)"), baseNumber("960a"), baseNumber("211")]).toEqual(["420", "960", "211"]);
});

describe("added sugars", () => {
  it.each(["Glucose syrup", "Brown sugar", "Jaggery powder", "Honey", "LACTOSE"])("%s is one", (name) =>
    expect(isAddedSugarName(name)).toBe(true),
  );
  it.each(["Sugar free sweetener", "Sorbitol", "Sugarcane fibre", "Milk solids", "Honey flavour"])(
    "%s is none",
    (name) => expect(isAddedSugarName(name)).toBe(false),
  );
});

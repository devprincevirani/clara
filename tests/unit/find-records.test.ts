import { describe, expect, it } from "vitest";
import { searchRecords, similarRecords } from "@/features/staff/unknown/find-records";
import { loadSeedRecords } from "../../prisma/seed/load";

const records = loadSeedRecords().map(({ slug, texts, aliases, insNumber = null }) => ({
  slug,
  name: texts.en!.displayName,
  names: aliases,
  insNumber,
}));
const similar = (word: string) => similarRecords(word, records).map(({ slug }) => slug);
const search = (text: string) =>
  searchRecords(text, records).map(({ record, by }) => [record.slug, by]);

describe("records that look like a word", () => {
  it.each([
    ["Milk", "milk-solids"],
    ["Crystal sugar", "sugar"],
    ["Wheat flour", "refined-wheat-flour"],
    ["Sunflower lecithin", "lecithin"],
    ["Tartrazin", "tartrazine"],
  ])("come first for %s", (word, slug) => {
    expect(similar(word)[0]).toBe(slug);
  });

  it("are none when no name has a word in common", () => {
    for (const word of ["Palm oil", "INS 503(ii)", "Vanillin", ""]) {
      expect(similar(word)).toEqual([]);
    }
  });

  it("are never more than a few", () => {
    const many = Array.from({ length: 40 }, (_, place) => ({
      name: `Milk ${place}`,
      names: [],
      insNumber: null,
    }));
    expect(similarRecords("Milk", many)).toHaveLength(6);
  });
});

describe("the search", () => {
  it("shows every record while nothing is typed", () => {
    expect(search(" ")).toHaveLength(records.length);
  });

  it("finds other names, and says which one it was", () => {
    expect(search("maida")).toEqual([["refined-wheat-flour", null]]);
    expect(search("SUCROSE")).toEqual([["sugar", "Sucrose"]]);
  });

  it("finds a number in the way labels write it", () => {
    expect(search("ins 211")).toEqual([["sodium-benzoate", "INS 211"]]);
  });

  it("does not care about the order of the words", () => {
    expect(search("flour wheat").map(([slug]) => slug)).toEqual([
      "refined-wheat-flour",
      "whole-wheat-flour",
    ]);
  });

  it("finds nothing for an unknown name", () => {
    expect(search("palm")).toEqual([]);
  });
});

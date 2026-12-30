import { describe, expect, it } from "vitest";
import { officialSources } from "@/config/sources";
import { recordAliases } from "@/features/ingredients/import-records";
import { ingredientRecordSchema } from "@/features/ingredients/record";
import { loadSeedRecords } from "../../prisma/seed/load";

const records = loadSeedRecords();

function repeated(values: string[]) {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

describe("starting ingredients", () => {
  it("has at least 20 records", () => {
    expect(records.length).toBeGreaterThanOrEqual(20);
  });

  it("never uses the same slug, number or name twice", () => {
    expect(repeated(records.map((record) => record.slug))).toEqual([]);
    expect(repeated(records.flatMap((r) => r.insNumber ?? []))).toEqual([]);
    expect(
      repeated(
        records.flatMap((r) => recordAliases(r).map((a) => a.normalized)),
      ),
    ).toEqual([]);
  });

  it("uses only documents that the home page names", () => {
    const named = new Set<string>(officialSources.map(({ title }) => title));
    const used = records.flatMap(({ sources }) => sources.map(({ title }) => title));
    expect(used.filter((title) => !named.has(title))).toEqual([]);
  });

  it("links every variant to a general record", () => {
    const slugs = new Set(records.map((record) => record.slug));
    const wrong = records.filter((r) => r.variantOf && !slugs.has(r.variantOf));
    expect(wrong).toEqual([]);
  });

  it("uses only official sources", () => {
    const hosts = records.flatMap((record) =>
      record.sources.map((source) => new URL(source.url).hostname),
    );
    expect([...new Set(hosts)].sort()).toEqual([
      "codex.fao.org",
      "www.fssai.gov.in",
    ]);
  });

  it("names the allergen rule for every record with an allergen", () => {
    const missing = records
      .filter((record) => record.allergens.length > 0)
      .filter(
        (record) =>
          !record.sources.some((s) => s.section.startsWith("Regulation 5(14)")),
      );
    expect(missing).toEqual([]);
  });

  it("links every INS number to the Codex page with that number", () => {
    const wrong = records
      .filter((record) => record.insNumber)
      .filter(
        (record) =>
          !record.sources.some(
            (source) =>
              source.section.endsWith(`INS ${record.insNumber}`) &&
              source.url.includes("additiveId="),
          ),
      );
    expect(wrong).toEqual([]);
  });
});

describe("record rules", () => {
  const sugar = records.find((record) => record.slug === "sugar")!;
  const citricAcid = records.find((record) => record.slug === "citric-acid")!;
  const accepts = (record: unknown) =>
    ingredientRecordSchema.safeParse(record).success;

  it("accepts a complete record", () => {
    expect(accepts(sugar)).toBe(true);
    expect(accepts(citricAcid)).toBe(true);
  });

  it("refuses a record without a source", () => {
    expect(accepts({ ...sugar, sources: [] })).toBe(false);
  });

  it("refuses a record without English text", () => {
    expect(accepts({ ...sugar, texts: {} })).toBe(false);
  });

  it("refuses a verdict word", () => {
    const text = { ...sugar.texts.en!, caution: "This is bad for you." };
    expect(accepts({ ...sugar, texts: { en: text } })).toBe(false);
  });

  it("refuses an additive without a class", () => {
    expect(accepts({ ...citricAcid, functionalClasses: [] })).toBe(false);
  });

  it("refuses an INS number on a food", () => {
    expect(accepts({ ...sugar, insNumber: "330" })).toBe(false);
  });

  it.each(["INS 211", "E211", "211()", "21"])("refuses the number %j", (ins) => {
    expect(accepts({ ...citricAcid, insNumber: ins })).toBe(false);
  });
});

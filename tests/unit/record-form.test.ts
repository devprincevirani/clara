import { describe, expect, it } from "vitest";
import { emptyForm, toForm, type RecordForm } from "@/features/ingredients/records/form";
import { readRecordForm } from "@/features/ingredients/records/form-input";
import type { StaffRecord } from "@/features/ingredients/records/repository";

const source = {
  publisher: "FSSAI",
  title: "Labelling Regulations",
  url: "https://www.fssai.gov.in/labelling.pdf",
  section: "Regulation 5(2)(d)",
};

const palmOil: RecordForm = {
  ...emptyForm("Palm oil"),
  kind: "FOOD",
  explanation: "An oil from the fruit of the oil palm.",
  sources: [source],
};
const colour: RecordForm = {
  ...palmOil,
  displayName: "Curcumin (turmeric colour)",
  names: [],
  kind: "ADDITIVE",
  insNumber: "INS 100(i)",
  functionalClasses: ["colour"],
};

const record = (form: RecordForm, current: StaffRecord | null = null) => {
  const read = readRecordForm(form, current);
  if ("errors" in read) throw new Error(JSON.stringify(read.errors));
  return read.record;
};
const errors = (form: Partial<RecordForm>) => {
  const read = readRecordForm({ ...palmOil, ...form }, null);
  return "errors" in read ? read.errors : {};
};

describe("a form that is complete", () => {
  it("becomes a record", () => {
    expect(record(palmOil)).toMatchObject({
      slug: "palm-oil",
      name: "Palm oil",
      kind: "FOOD",
      aliases: ["Palm oil"],
      texts: { en: { displayName: "Palm oil", purpose: null, caution: null } },
    });
  });

  it("takes the main name from the name shoppers see", () => {
    expect(record(colour)).toMatchObject({
      name: "Curcumin",
      slug: "curcumin",
      insNumber: "100(i)",
    });
  });

  it("writes down today as the day a new source was read, and keeps the old days", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(record(palmOil).sources[0]!.accessedAt).toBe(today);

    const old = { ...source, accessedAt: "2026-01-02" };
    const current = {
      ...record(palmOil),
      names: ["Palm oil"],
      sources: [old],
    } as unknown as StaffRecord;
    const added = { ...source, section: "Schedule II" };
    const { sources } = record({ ...palmOil, sources: [source, added] }, current);
    expect(sources.map(({ accessedAt }) => accessedAt)).toEqual(["2026-01-02", today]);
  });

  it("keeps the address name of a record when its name changes", () => {
    const current = { slug: "palm-oil", sources: [] } as unknown as StaffRecord;
    expect(record({ ...palmOil, displayName: "Oil palm oil" }, current).slug).toBe("palm-oil");
  });

  it("drops what only an additive can have when it is a food", () => {
    const food = record({ ...colour, kind: "FOOD" });
    expect(food.insNumber).toBeUndefined();
    expect(food.functionalClasses).toEqual([]);
  });

  it("never calls an additive an added sugar", () => {
    expect(record({ ...colour, isAddedSugar: true }).isAddedSugar).toBe(false);
  });

  it.each(["New", "पाम तेल"])("gives %j an address that is free", (displayName) => {
    expect(record({ ...palmOil, displayName }).slug).toMatch(/^record-[a-z0-9]{8}$/);
  });

  it("uses the same place in a document only once", () => {
    expect(record({ ...palmOil, sources: [source, source] }).sources).toHaveLength(1);
  });
});

describe("a form with a mistake", () => {
  it("names every field that is empty", () => {
    const read = readRecordForm(emptyForm(), null);
    expect(read).toEqual({
      errors: {
        displayName: "missing",
        kind: "missing",
        explanation: "missing",
        sources: "missing",
      },
    });
  });

  it.each(["explanation", "purpose", "caution"] as const)(
    "refuses a word that judges in %s",
    (field) => {
      expect(errors({ [field]: "This is safe to eat." })).toEqual({ [field]: "verdict" });
      expect(errors({ [field]: "Harmful in large amounts." })).toEqual({ [field]: "verdict" });
    },
  );

  it("wants a job for an additive, and a real number", () => {
    expect(errors({ kind: "ADDITIVE" })).toEqual({ functionalClasses: "missing" });
    for (const insNumber of ["abc", "12", "INS 100, INS 101"]) {
      expect(errors({ ...colour, insNumber })).toEqual({ insNumber: "number" });
    }
  });

  it("wants the place in the document, and an https address", () => {
    const other = (change: object) => errors({ sources: [source, { ...source, ...change }] });
    expect(other({ section: " " })).toEqual({ "sources.1": "missing" });
    for (const url of ["http://example.com/a", "javascript:alert(1)", "fssai.gov.in"]) {
      expect(other({ url })).toEqual({ "sources.1": "address" });
    }
  });

  it("refuses texts that are too long", () => {
    expect(errors({ explanation: "a".repeat(601) })).toEqual({ explanation: "long" });
    expect(errors({ names: ["a".repeat(121)] })).toEqual({ names: "long" });
  });

  it("does not accept anything that is no form", () => {
    expect(() => readRecordForm({ ...palmOil, status: "VERIFIED" }, null)).toThrow();
    expect(() => readRecordForm({ ...palmOil, allergens: ["GOLD"] }, null)).toThrow();
  });
});

it("fills the form from a record and gets the same record back", () => {
  const first = record(colour);
  const stored = {
    ...first,
    ...first.texts.en!,
    names: [first.name, ...first.aliases],
    variantOf: null,
  } as unknown as StaffRecord;
  const again = record(toForm(stored), stored);
  expect({ ...again, aliases: [] }).toEqual({ ...first, aliases: [] });
});

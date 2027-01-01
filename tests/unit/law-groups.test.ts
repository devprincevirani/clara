import { describe, expect, it } from "vitest";
import { readLaw, unknownGroups } from "@/features/ingredients/find/law-groups";
import { findInFssai } from "@/features/ingredients/find/places/fssai";
import file from "@/features/ingredients/find/places/fssai-pages.json";

const read = async (...names: string[]) => readLaw(await findInFssai(names), names);
const groups = async (...names: string[]) => (await read(...names)).map(({ who }) => who);

/** Compared by hand with the documents of FSSAI, pages 14, 34, 35 and 37. */
describe("the warnings that the law of India asks for", () => {
  it.each([
    [["Aspartame"], ["children who have fits", "pregnant women", "breastfeeding women", "people with PKU, an illness from birth"]],
    [["Acesulfame K", "Acesulfame potassium"], ["children", "pregnant women", "breastfeeding women"]],
    [["Saccharin"], ["children"]],
    [["Caffeine"], ["children", "pregnant women", "breastfeeding women", "people sensitive to caffeine"]],
    [["MSG", "Monosodium glutamate"], ["infants below 12 months", "pregnant women"]],
    [["Sorbitol"], []],
    [["Sugar"], []],
  ])("for %s are %s", async (names, expected) => expect(await groups(...names)).toEqual(expected));

  it("come with the exact words and the page", async () => {
    const [fact] = await read("Saccharin");
    expect(fact).toMatchObject({
      kind: "AVOID",
      text: "It is not recommended for them.",
      source: { publisher: "FSSAI", section: expect.stringMatching(/^page \d+$/) },
    });
    const page = Number(fact!.source!.section.split(" ")[1]);
    expect(file.pages.some((each) => each.page === page && each.text.includes(fact!.quote!))).toBe(true);
  });

  it("name no group that Clara does not know", () => {
    const warnings = file.pages.flatMap(({ text }) => text.match(/not recommended for[^.(*”"]+/gi) ?? []);
    expect(warnings.length).toBeGreaterThanOrEqual(8);
    expect(warnings.flatMap(unknownGroups)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import {
  checkFact,
  findQuote,
  hasHardWord,
  hasSameNumbers,
  perKilogram,
  wholeItem,
  type Draft,
} from "@/features/ingredients/find/check-fact";
import type { Passage } from "@/features/ingredients/find/passage";

const page = (text: string, other: Partial<Passage> = {}, section = "Caffeine"): Passage => ({
  place: "medlineplus",
  source: { publisher: "MedlinePlus", title: "Health topics", url: "https://medlineplus.gov/x.html", section },
  text,
  isOnlyAbout: true,
  ...other,
});
const caffeine = page(
  "Caffeine is a bitter substance. For most people, it is not harmful to consume up to 400mg of caffeine a day. Too much of it can cause trouble sleeping. Water may contain up to 145 mg of caffeine per litre. Ask your doctor about caffeine if you: Are pregnant. Have trouble sleeping. Have high blood pressure. It can cause: Headaches.",
);
const law = page(
  "(i) Contains Sulphite. (ii) Not recommended for phenylketonurics (if Aspartame is added). (iii) Not recommended for children (if Saccharin is added). (iv) Other.",
  { isOnlyAbout: false },
  "page 34",
);
const illness = page(
  "People cannot digest lactose. You may feel sick after foods with lactose in them.",
  { isOnlyAbout: false },
  "Lactose Intolerance",
);

const limit: Draft = {
  kind: "LIMIT",
  text: "Most people can have up to 400 mg a day.",
  who: "",
  source: "T1",
  quote: "For most people, it is not harmful to consume up to 400mg of caffeine a day.",
};
const check = (draft: Partial<Draft>, passage = caffeine, names = ["Caffeine"]) =>
  checkFact({ ...limit, ...draft }, [passage], names);

describe("a fact that is true", () => {
  it("passes, with the words of the source itself", () => {
    const answer = check({ quote: "for most people it is NOT harmful to consume up to 400mg of caffeine a day" });
    expect(answer).toMatchObject({
      fact: { kind: "LIMIT", text: limit.text, who: null, quote: limit.quote, source: caffeine.source },
    });
  });

  it("gets the whole item of a law, so that the name is in it", () => {
    const draft = {
      kind: "AVOID",
      who: "People with PKU",
      text: "They should avoid it.",
      quote: "Not recommended for phenylketonurics",
    } as const;
    expect(check(draft, law, ["Aspartame"])).toMatchObject({
      fact: {
        who: "people with PKU",
        quote: "Not recommended for phenylketonurics (if Aspartame is added).",
      },
    });
  });
});

describe("the words of a fact", () => {
  const msg = page("NOT RECOMMENDED FOR INFANTS BELOW -12 MONTHS. It gives colour. Persons sensitive to it avoid it.");
  const turmeric = page("The use of turmeric supplements during pregnancy may be unsafe.", {}, "Turmeric");

  it("say when only supplements are meant, because food is something else", () => {
    const draft = { kind: "AVOID", who: "pregnant women", quote: turmeric.text } as const;
    const say = (text: string) => check({ ...draft, text }, turmeric, ["Turmeric"]);
    expect(say("It may cause problems for them.")).toEqual({ problem: "onlyPills" });
    expect(say("Supplements with it may cause problems for them.")).toHaveProperty("fact");
  });

  it.each([
    [{ kind: "AVOID", who: "Infants below -12 months", text: "It is not recommended for them.", quote: "NOT RECOMMENDED FOR INFANTS BELOW -12 MONTHS" }, "infants below 12 months", "It is not recommended for them."],
    [{ kind: "AVOID", who: "persons sensitive to it", text: "they avoid it.", quote: "Persons sensitive to it avoid it." }, "people sensitive to it", "They avoid it."],
    [{ kind: "AVOID", who: "pregnant", text: "They should avoid it or ask their doctor.", quote: "NOT RECOMMENDED FOR INFANTS" }, "pregnant women", "It is not recommended for them."],
    [{ kind: "AVOID", who: "high blood pressure", text: "They avoid it.", quote: "sensitive to it avoid it." }, "people with high blood pressure", "They avoid it."],
    [{ kind: "AVOID", who: "have high blood pressure", text: "They avoid it.", quote: "sensitive to it avoid it." }, "people who have high blood pressure", "They avoid it."],
    [{ kind: "WHY", who: "nobody", text: "It gives food its color and flavor.", quote: "It gives colour." }, null, "It gives food its colour and flavour."],
  ] satisfies [Partial<Draft>, string | null, string][])("are tidied: %o", (draft, who, text) => {
    expect(check(draft, msg, ["MSG"])).toMatchObject({ fact: { who, text } });
  });
});

describe("an AI that lies", () => {
  const lies: [string, Partial<Draft>, Passage?, string[]?][] = [
    ["quote", { quote: "Caffeine protects you from every illness." }],
    ["quote", { quote: "up to 4000mg of caffeine a day" }],
    // Two pieces with words left out between them.
    ["quote", { quote: "For most people, it is harmful to consume up to 400mg of caffeine a day." }],
    ["source", { source: "T2" }],
    ["source", { source: "the internet" }],
    ["number", { text: "Most people can have up to 4000 mg a day." }],
    ["number", { text: "Most people can have up to 400 g a day." }],
    ["number", { text: "Most people can have up to four cups a day." }],
    ["verdict", { text: "Up to 400 mg a day is safe." }],
    ["verdict", { text: "It is harmful above 400 mg a day." }],
    // A rule for factories is no limit for a person.
    ["notDaily", { text: "Water may have up to 145 mg of it per litre.", quote: "Water may contain up to 145 mg of caffeine per litre." }],
    ["notDaily", { text: "Water may have up to 145 mg a day.", quote: "Water may contain up to 145 mg of caffeine per litre." }],
    ["notDaily", { text: "About 400 mg a day is a lot of coffee.", quote: limit.quote }],
    ["noEffect", { text: "It has no known side effects." }],
    ["noEffect", { text: "There is no daily limit for it." }],
    ["allergen", { text: "It is made from milk." }],
    ["animals", { kind: "EFFECT", text: "It can cause cancer.", quote: "A study suggested that it can cause cancer in rats." }, page("A study suggested that it can cause cancer in rats.")],
    ["form", { text: "Read more at www.example.com today." }],
    ["form", { text: "<b>Up to 400 mg a day.</b>" }],
    ["form", { kind: "AVOID", who: "", text: "They should avoid it." }],
    ["form", { text: "It ".repeat(200) }],
    // The next item of the list is about something else.
    ["otherIngredient", { kind: "AVOID", who: "children", text: "They should avoid it.", quote: "Not recommended for children" }, law, ["Aspartame"]],
    ["onlyForIll", { kind: "EFFECT", text: "You may feel sick after it.", quote: "You may feel sick after foods with lactose in them." }, illness, ["Lactose"]],
  ];
  it.each(lies)("is caught: %s %o", (problem, draft, passage, names) => {
    expect(check(draft, passage, names)).toEqual({ problem });
  });

  it("may say what happens to people with an illness, when it names the illness", () => {
    const draft = {
      kind: "EFFECT",
      text: "People with lactose intolerance may feel sick after it.",
      quote: "You may feel sick after foods with lactose in them.",
    } as const;
    expect(check(draft, illness, ["Lactose"])).toHaveProperty("fact");
  });

  it("may repeat an allergen that the source names", () => {
    const whey = page("Whey powders are milk products obtained by drying whey.", {}, "page 12");
    const draft = { kind: "WHAT", text: "It is made from milk.", quote: "Whey powders are milk products" } as const;
    expect(check(draft, whey, ["Whey powder"])).toHaveProperty("fact");
  });
});

describe("a list", () => {
  const ask = (quote: string) =>
    check({ kind: "AVOID", who: "persons with high blood pressure", text: "They should ask their doctor.", quote });

  it("is proven by its start and one of its items", () => {
    expect(ask("Ask your doctor about caffeine if you: Have high blood pressure.")).toMatchObject({
      fact: {
        who: "people with high blood pressure",
        quote: "Ask your doctor about caffeine if you: … Have high blood pressure.",
      },
    });
  });

  it("gets its start from our code when the AI quotes only the item", () => {
    expect(ask("Have trouble sleeping.")).toMatchObject({
      fact: { quote: "Ask your doctor about caffeine if you: … Have trouble sleeping." },
    });
    // This list only says what can happen.
    expect(ask("Headaches.\" \"")).toEqual({ problem: "quote" });
    expect(ask("It can cause: Headaches.")).toEqual({ problem: "noAdvice" });
  });

  it.each([
    "Ask your doctor about caffeine if you: Have diabetes.",
    // The item of another list, and a start that the text does not have.
    "Ask your doctor about caffeine if you: Headaches are common.",
    "Ask your doctor about caffeine if you: It can cause: Headaches.",
    "Never have caffeine if you: Have high blood pressure.",
  ])("does not prove %s", (quote) => expect(ask(quote)).toEqual({ problem: "quote" }));
});

it("finds a quote only as one piece", () => {
  expect(findQuote("Up to 5 g, a day.", "up to 5 g a day")).toBe("Up to 5 g, a day.");
  expect(findQuote("Up to 5 g, a day.", "up to a day")).toBeNull();
  // One word proves nothing.
  expect(findQuote("Up to 5 g, a day.", "day")).toBeNull();
});

it("leaves a quote alone that stands in no list", () => {
  expect(wholeItem("Caffeine is bitter. It is old.", "It is old.")).toBe("It is old.");
});

it("compares numbers with their units", () => {
  expect(hasSameNumbers("400 mg", "400 milligrams")).toBe(true);
  expect(hasSameNumbers("2400 mg", "2,400mg")).toBe(true);
  // "1,400mg" is not "1" and "400 mg".
  expect(hasSameNumbers("400 mg", "1,400mg")).toBe(false);
  expect(hasSameNumbers("under 1 year", "below 1 year")).toBe(true);
  expect(hasSameNumbers("12 years", "12 months")).toBe(false);
  expect(hasSameNumbers("10 percent", "10 per cent. or more")).toBe(true);
  expect(hasSameNumbers("three cups", "3 cups")).toBe(true);
  expect(hasSameNumbers("no number", "400 mg")).toBe(true);
});

it("reads an amount for each kilogram only when it is clear", () => {
  expect(perKilogram("3 mg per kg of body weight a day", "Up to 3 mg a day for each kg.")).toBe(3);
  expect(perKilogram("3 mg/kg or 5 mg/kg", "Up to 3 mg a day for each kg.")).toBeNull();
  expect(perKilogram("400 mg a day", "Up to 400 mg a day.")).toBeNull();
});

it("notices hard words, but not those that are explained", () => {
  expect(hasHardWord({ who: "", text: "It is a diuretic." })).toBe(true);
  expect(hasHardWord({ who: "phenylketonurics", text: "They avoid it." })).toBe(true);
  expect(hasHardWord({ who: "", text: "It can have a laxative effect (you need the toilet more)." })).toBe(false);
  expect(hasHardWord({ who: "", text: "It can make you need the toilet more." })).toBe(false);
});

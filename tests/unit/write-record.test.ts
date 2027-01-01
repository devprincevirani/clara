import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import type { Draft } from "@/features/ingredients/find/check-fact";
import { lookUp, type Wanted } from "@/features/ingredients/find/look-up";
import { writeRecord } from "@/features/ingredients/find/write-record";
import { pretendPage, pretendRoot, rootSays } from "../pretend-sources";

const stop = new AbortController().signal;
const prompts = { find: "Write facts.", compare: "Compare facts." };
const read = async (url: string) => {
  const page = pretendPage(url);
  if (page === null) throw new Error("Status 404");
  return page;
};

const fact = (kind: Draft["kind"], text: string, quote: string, who = ""): Draft => ({
  kind,
  text,
  who,
  quote,
  source: "T1",
});
const what = fact("WHAT", "The dried root of a river plant.", rootSays.what);
const effect = fact("EFFECT", "More than 5 g a day can cause headaches.", rootSays.effect);
const limit = fact("LIMIT", "Most adults can have up to 3 g a day.", rootSays.limit);
const avoid = fact("AVOID", "It is not recommended for them.", rootSays.avoid, "children under 12 years");

/**
 * A model that writes these facts, one list for each time it is asked, and whose
 * second call says no to the facts in "denied".
 */
function writing(rounds: Draft[][], denied: string[] = []) {
  const asked: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      const text = JSON.stringify(prompt);
      asked.push(text);
      const count = text.match(/Fact \d+ \(/g)?.length;
      const answer = count
        ? {
            answers: Array.from({ length: count }, (_, place) => ({
              fact: place + 1,
              sameIngredient: true,
              supported: !denied.some((words) =>
                text.split(/Fact \d+ \(/)[place + 1]!.split("Quote,")[0]!.includes(words),
              ),
            })),
          }
        : { facts: rounds.shift() ?? [] };
      return {
        content: [{ type: "text", text: JSON.stringify(answer) }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 5, text: 5, reasoning: undefined },
        },
        warnings: [],
      };
    },
  });
  return { model, asked };
}

async function write(
  rounds: Draft[][],
  { denied, wanted = { name: `${pretendRoot} a`, numbers: [] } }: { denied?: string[]; wanted?: Wanted } = {},
) {
  const { model, asked } = writing(rounds, denied);
  const onTokens = vi.fn();
  const lookup = await lookUp(wanted, read, stop);
  const written = await writeRecord(model, prompts, wanted, lookup, stop, onTokens);
  return { ...written, asked, onTokens };
}
const said = (facts: { kind: string; text: string }[] = []) => facts.map(({ kind, text }) => `${kind} ${text}`);

describe("writeRecord", () => {
  it("keeps what the source proves, each fact with its source", async () => {
    const { record, leftOut, onTokens } = await write([[what, avoid, effect, limit]]);
    expect(said(record?.facts)).toEqual([
      "WHAT The dried root of a river plant.",
      "AVOID It is not recommended for them.",
      "EFFECT More than 5 g a day can cause headaches.",
      "LIMIT Most adults can have up to 3 g a day.",
    ]);
    for (const { source, quote } of record!.facts) {
      expect(source?.publisher).toBe("MedlinePlus");
      expect(Object.values(rootSays)).toContain(quote);
    }
    expect(record).toMatchObject({ kind: "FOOD", insNumber: null, allergens: [], isAddedSugar: false });
    expect(leftOut).toEqual([]);
    expect(onTokens).toHaveBeenCalledTimes(2);
  });

  it("lets no invented, changed or judging fact through", async () => {
    const lies = [
      fact("EFFECT", "It heals every illness.", "Pretend root heals every illness."),
      { ...limit, text: "Most adults can have up to 30 g a day." },
      fact("WHY", "A healthy way to make food bitter.", rootSays.why),
      fact("EFFECT", "It has no side effects at all.", rootSays.effect),
    ];
    const { record, leftOut } = await write([[what, ...lies], lies]);
    expect(said(record?.facts)).toEqual(["WHAT The dried root of a river plant."]);
    expect(leftOut.map(({ problem }) => problem)).toEqual(["quote", "number", "verdict", "noEffect"]);
  });

  it("lets the AI correct a fact once, and tells it why", async () => {
    const { record, asked } = await write([[what, { ...limit, text: "Up to 30 g a day." }], [limit]]);
    expect(said(record?.facts)).toContain("LIMIT Most adults can have up to 3 g a day.");
    expect(asked).toHaveLength(4);
    expect(asked[2]).toContain("A number or its unit is not in the quote.");
  });

  it("asks again about a limit or a warning that the AI has skipped", async () => {
    const { record, asked } = await write([[what, avoid, effect], [limit]]);
    expect(said(record?.facts)).toContain("LIMIT Most adults can have up to 3 g a day.");
    expect(asked[2]).toContain(`- T1: ${rootSays.limit}`);
    expect(asked[2]).not.toContain(`- T1: ${rootSays.effect}`);
  });

  it("leaves out what the second call does not confirm", async () => {
    const { record, leftOut } = await write([[what, effect], [effect]], { denied: ["headaches"] });
    expect(said(record?.facts)).toEqual(["WHAT The dried root of a river plant."]);
    expect(leftOut).toMatchObject([{ problem: "notProven" }]);
  });

  it("saves nothing when nobody knows what the ingredient is", async () => {
    expect((await write([[limit]])).record).toBeNull();
    expect((await write([[]])).record).toBeNull();
  });

  it("says the same thing only once", async () => {
    const women = fact("AVOID", "It is not recommended for them.", rootSays.avoid, "children");
    const both = { ...women, who: "pregnant women or children" };
    const { record } = await write([[what, women, both, effect, { ...effect, text: "Headaches can come from more than 5 g a day." }]]);
    expect(record?.facts.map(({ kind, who }) => who ?? kind)).toEqual([
      "WHAT",
      "pregnant women or children",
      "EFFECT",
    ]);
  });

  it("lets the law win over softer advice of another source", async () => {
    const wanted = { name: "Caffeine", numbers: [] };
    const lookup = await lookUp(wanted, read, stop);
    const law = lookup.passages.findIndex(({ text }) => text.includes("persons sensitive to caffeine"));
    lookup.passages.push({
      place: "medlineplus",
      source: { publisher: "MedlinePlus", title: "Health topics", url: "https://medlineplus.gov/x.html", section: "Caffeine" },
      text: "Children and teens should ask a doctor.",
      isOnlyAbout: true,
    });
    const last = `T${lookup.passages.length}`;
    const { model } = writing([
      [
        { ...fact("WHAT", "Something for a doctor.", "should ask a doctor."), source: last },
        { ...fact("AVOID", "They should ask a doctor.", "Children and teens should ask a doctor.", "children and teens"), source: last },
        { ...fact("AVOID", "It is not recommended for them.", "Not recommended for children, pregnant or lactating women, persons sensitive to caffeine.", "children"), source: `T${law + 1}` },
      ],
    ]);
    const { record } = await writeRecord(model, prompts, wanted, lookup, stop, vi.fn());
    expect(record!.facts.flatMap(({ who, source }) => (who ? `${source!.publisher} ${who}` : []))).toEqual([
      "FSSAI children",
      "FSSAI pregnant women",
      "FSSAI breastfeeding women",
      "FSSAI people sensitive to caffeine",
      "MedlinePlus children and teens",
    ]);
  });

  it("writes the limit of WHO itself, whatever the AI says", async () => {
    const wanted = { name: "Sucralose", numbers: ["955"] };
    const { record } = await write([[{ ...limit, text: "Up to 150 mg for each kg a day." }]], { wanted });
    const facts = record!.facts.filter(({ kind }) => kind === "LIMIT");
    expect(facts).toMatchObject([
      {
        text: "Up to 15 mg a day for each kg of body weight.",
        mgPerKg: 15,
        quote: "Evaluation year: 2001. ADI: 0-15 mg/kg bw",
        source: { publisher: "WHO and FAO" },
      },
    ]);
  });

  it("knows an additive also when the AI writes nothing", async () => {
    const { record } = await write([[]], { wanted: { name: "Sorbitol", numbers: ["420"] } });
    expect(record).toMatchObject({
      name: "Sorbitol",
      displayName: "Sorbitol",
      kind: "ADDITIVE",
      insNumber: "420(i)",
      functionalClasses: ["sweetener", "humectant"],
    });
    // The label says "INS 420", and both must lead to this record.
    expect(record!.aliases).toContain("INS 420");
    expect(said(record!.facts)).toEqual([
      "WHAT A food additive, used as a sweetener.",
      "LIMIT The experts of WHO and FAO saw no need for a limit in numbers.",
    ]);
  });

  it("takes allergens from our own word list only", async () => {
    const wanted = { name: `${pretendRoot} with milk`, numbers: [] };
    const { record } = await write([[what]], { wanted });
    expect(record?.allergens).toEqual(["MILK"]);
  });

  it("sends the AI the name and the official texts, and nothing else", async () => {
    const { asked } = await write([[what]]);
    expect(asked[0]).toContain("Ingredient: Pretend root a");
    expect(asked[0]).toContain(rootSays.limit);
    expect(asked[0]).toContain("Write facts.");
  });
});

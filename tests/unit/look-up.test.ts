import { describe, expect, it } from "vitest";
import { lookUp } from "@/features/ingredients/find/look-up";
import { joinLines, readEntities, readLines } from "@/features/ingredients/find/page-text";
import type { ReadPage } from "@/features/ingredients/find/read-page";
import { pretendPage, pretendRoot, rootSays } from "../pretend-sources";

const stop = new AbortController().signal;

/** Reads the pretend pages. "change" can break one. */
const reading = (change: (url: string) => string | null | undefined = () => undefined) => {
  const asked: string[] = [];
  const read: ReadPage = async (url) => {
    asked.push(url);
    const changed = change(url);
    const page = changed === undefined ? pretendPage(url) : changed;
    if (page === null) throw new Error("Status 503");
    return page;
  };
  return { read, asked };
};
const find = (name: string, numbers: string[] = [], read = reading().read) =>
  lookUp({ name, numbers }, read, stop);
const sections = (found: Awaited<ReturnType<typeof find>>) =>
  found.passages.map(({ source }) => `${source.publisher}: ${source.section}`);

describe("lookUp", () => {
  it("finds an additive by its name, with its jobs and its limit", async () => {
    const found = await find("Sorbitol", ["420"]);
    expect(found.additive).toMatchObject({ ins: "420(i)", classes: ["sweetener", "humectant"] });
    expect(found.names).toEqual(expect.arrayContaining(["Sorbitol", "D-Glucitol", "Sorbit"]));
    expect(found.limit).toMatchObject({
      mgPerKg: null,
      quote: "Evaluation year: 2001. ADI: NOT SPECIFIED",
      source: { publisher: "WHO and FAO", section: "D-Sorbitol, 2001" },
    });
    expect(sections(found)[0]).toBe("Codex: Sorbitol, INS 420(i)");
    // The law of India warns about it.
    expect(sections(found).some((section) => section.startsWith("FSSAI: page "))).toBe(true);
    expect(found.failed).toEqual([]);
  });

  it("knows an additive that the label names by another name", async () => {
    const found = await find("D-Sorbitol");
    expect(found.additive?.ins).toBe("420(i)");
  });

  it("knows an additive by its number alone", async () => {
    const found = await find("INS 955", ["955"]);
    expect(found.additive?.name).toBe("Sucralose (Trichlorogalactosucrose)");
    expect(found.names[0]).toBe("Sucralose");
    expect(found.limit).toMatchObject({ mgPerKg: 15, isForGroup: false });
  });

  it("says that a limit counts for a group", async () => {
    expect((await find("Sodium benzoate")).limit).toMatchObject({ mgPerKg: 20, isForGroup: true });
  });

  it("takes no limit that counts for another substance", async () => {
    const found = await find("Steviol glycosides", ["960"]);
    expect(found.additive?.classes).toEqual(["sweetener"]);
    expect(found.limit).toBeNull();
  });

  it.each([
    ["Garlic powder", ["955"]],
    ["Sodium carbonate", ["211"]],
    // 500(i) and 500(ii) are different things.
    ["INS 500", ["500"]],
  ])("does not guess what %s with the numbers %s is", async (name, numbers) => {
    const found = await find(name, numbers);
    expect(found.additive).toBeNull();
    expect(found.limit).toBeNull();
    expect(found.passages.filter(({ place }) => place === "codex")).toEqual([]);
  });

  it("finds nothing about a nonsense word", async () => {
    const found = await find("salt. **barn eggs");
    expect(found.passages).toEqual([]);
    expect(found.lookedIn).toHaveLength(7);
  });

  it("marks a page that is about an illness", async () => {
    const found = await find("Lactose");
    const pages = found.passages.filter(({ place }) => place === "medlineplus");
    expect(pages.map(({ source, isOnlyAbout }) => [source.section, isOnlyAbout])).toEqual([
      ["Lactose Intolerance", false],
    ]);
  });

  it("reads a page until its list of studies", async () => {
    const [page] = (await find("Turmeric")).passages.filter(({ place }) => place === "nccih");
    expect(page!.text).toContain("a plant in the ginger family");
    expect(page!.source.url).toBe("https://www.nccih.nih.gov/health/turmeric");
  });

  it("goes on when a source is down, and says which one", async () => {
    const { read } = reading((url) => (url.includes("who.int") ? null : undefined));
    const found = await find("Sorbitol", ["420"], read);
    expect(found.failed).toEqual(["jecfa"]);
    expect(found.lookedIn).not.toContain("jecfa");
    expect(found.additive?.ins).toBe("420(i)");
    expect(found.limit).toBeNull();
  });

  it("notices that a source has changed its page", async () => {
    const { read } = reading((url) =>
      /food-additives-list$|nccih/.test(url) ? "<main>We have a new website.</main>" : undefined,
    );
    const found = await find(`${pretendRoot} one`, [], read);
    expect(found.failed.sort()).toEqual(["codex", "nccih"]);
    expect(found.passages[0]!.text).toBe(Object.values(rootSays).join(" "));
  });

  it("sends only the name, without signs that a website would block", async () => {
    const { read, asked } = reading();
    await find("Vanilla* extract (natural)", [], read);
    const sent = asked.filter((url) => url.includes("SearchChemical"));
    expect(sent.map((url) => url.split("/").at(-1))).toEqual(["vanilla%20extract%20natural"]);
  });
});

describe("the text of a page", () => {
  it("has no menus, scripts or signs", () => {
    const html =
      '<nav>Menu</nav><main><script>bad()</script><h2>Use</h2><p>Up to 400&nbsp;mg,\n <b>not</b> more &amp; less</p></main><footer>x</footer>';
    expect(readLines(html)).toEqual(["Use", "Up to 400 mg, not more & less"]);
    expect(joinLines(readLines(html))).toBe("Use. Up to 400 mg, not more & less.");
  });
  it("keeps a sign that it does not know", () => {
    expect(readEntities("&bogus; &#8805; &#x2264;")).toBe("&bogus; ≥ ≤");
  });
});

import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allergenPhotos,
  clipFile,
  clips,
  clipStill,
  ingredientPhotos,
  otherPictures,
  photoFile,
  photoNames,
  photos,
} from "@/config/pictures";
import { mainJob } from "@/features/pictures/main-job";
import { loadSeedRecords } from "../../prisma/seed/load";

const file = (path: string) =>
  existsSync(new URL(`../../public${path}`, import.meta.url));
const records = loadSeedRecords();

describe("food pictures", () => {
  it.each(photoNames)("has every size of %s", (name) => {
    for (const width of [160, 480, 900, 1600] as const) {
      expect(file(photoFile(name, width)), `${name} ${width}`).toBe(true);
    }
  });

  it("has every clip and its still picture", () => {
    for (const name of Object.keys(clips) as (keyof typeof clips)[]) {
      expect(file(clipFile(name))).toBe(true);
      expect(file(clipStill(name))).toBe(true);
    }
  });

  it("knows where every picture comes from", () => {
    for (const source of Object.values({ ...photos, ...clips, ...otherPictures })) {
      expect(source.licence).toBeTruthy();
      // A picture without a page is one we made, and it says so.
      if (source.page) expect(source.page).toMatch(/^https:\/\//);
      else expect(source).toMatchObject({ licence: "own", changed: expect.any(String) });
    }
  });

  it("has no file without a source", () => {
    const folder = new URL("../../public/pictures/", import.meta.url);
    const names = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .map((entry) => entry.name.replace(/-(160|480|900|1600|large)\.webp$/, ""));
    expect([...new Set(names)].sort()).toEqual([...photoNames].sort());
  });
});

describe("the picture of an ingredient", () => {
  it("belongs to a real record", () => {
    const slugs = records.map(({ slug }) => slug);
    for (const slug of Object.keys(ingredientPhotos)) expect(slugs).toContain(slug);
  });

  it("never shows an additive as if the photo were the additive itself", () => {
    for (const { slug, kind } of records) {
      if (kind === "ADDITIVE" && ingredientPhotos[slug]) {
        expect(ingredientPhotos[slug].shows, slug).not.toBe("itself");
      }
    }
  });

  it("is missing only where the tile has words to show instead", () => {
    const without = records.filter(({ slug }) => !ingredientPhotos[slug]);
    expect(without.map(({ slug }) => slug).sort()).toEqual([
      "acesulfame-potassium",
      "aspartame",
      "citric-acid",
      "dextrose",
      "monosodium-glutamate",
      "potassium-sorbate",
      "sodium-benzoate",
      "sodium-metabisulphite",
    ]);
  });

  it("covers every allergen group, or says that there is no photo", () => {
    expect(
      Object.entries(allergenPhotos)
        .filter(([, name]) => name === null)
        .map(([group]) => group),
    ).toEqual(["SULPHITE"]);
  });
});

describe("the job to show first", () => {
  it("is the one on the label", () => {
    expect(mainJob(["antioxidant", "emulsifier"], "antioxidant")).toBe("antioxidant");
  });

  it("is the only one the record has", () => {
    expect(mainJob(["preservative"], null)).toBe("preservative");
  });

  it("is one that we can show", () => {
    expect(mainJob(["antioxidant", "emulsifier"], null)).toBe("emulsifier");
  });

  it("is not chosen when we cannot know it", () => {
    expect(mainJob(["acidity-regulator", "antioxidant"], null)).toBeNull();
    expect(mainJob([], null)).toBeNull();
  });
});

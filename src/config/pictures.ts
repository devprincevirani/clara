import type { AllergenGroup } from "@/generated/prisma/enums";

/**
 * Every picture of the app: which ingredient or allergen it stands for, and
 * where it comes from. The files are made by "npm run pictures".
 *
 * Rules: a real photo first. A changed colour or a picture we made is marked
 * here. An ingredient without a true photo has no entry, and the screen then
 * shows words. Never add a photo that only looks similar.
 */

export const photoNames = [
  "atta",
  "bread",
  "caramel",
  "cocoa",
  "eggs",
  "fish",
  "flour",
  "milk",
  "oilwater",
  "peanut",
  "prawns",
  "salt",
  "soy",
  "sugar",
  "wheat",
  "yellow",
] as const;

export type PhotoName = (typeof photoNames)[number];

type Source = {
  /** The page the picture comes from. Null when we made it. */
  page: string | null;
  /** Null when we could not read the name on that page. */
  by: string | null;
  licence: "Pexels" | "CC0" | "own";
  /** What we changed, or how we made it. */
  changed?: string;
  /** The colour is not the one of the original. The screen says so. */
  tinted?: true;
};

/** Pexels: free to use and to change, also in a product that is sold. */
const photo = (id: number, by: string, more?: Pick<Source, "changed" | "tinted">) => ({
  page: `https://www.pexels.com/photo/${id}/`,
  by,
  licence: "Pexels" as const,
  ...more,
});
const clip = (id: number, more?: Pick<Source, "changed" | "tinted">) => ({
  page: `https://www.pexels.com/video/${id}/`,
  by: null,
  licence: "Pexels" as const,
  ...more,
});

const cutOut = { changed: "Background removed" };
const tinted = (changed: string) => ({ changed, tinted: true as const });

export const photos: Record<PhotoName, Source> = {
  atta: photo(6287581, "Klaus Nielsen", tinted("White flour in the colour of atta")),
  bread: photo(6935682, "Alexas Fotos"),
  caramel: photo(6749418, "Engin Akyurt", tinted("Orange ink made brown")),
  cocoa: photo(5252060, "Diego Concepción"),
  eggs: photo(19891628, "Ben Molyneux", cutOut),
  fish: photo(19993441, "Alex Bayev", cutOut),
  flour: photo(6287581, "Klaus Nielsen"),
  milk: photo(5336006, "elif tekkaya", cutOut),
  oilwater: photo(30158142, "Landiva Weber"),
  peanut: photo(7717463, "Marina Leonova"),
  prawns: photo(33653815, "Engin Akyurt"),
  salt: photo(7717461, "Marina Leonova"),
  soy: photo(4518599, "Polina Tankilevitch"),
  sugar: photo(19243767, "Jason Deines", cutOut),
  wheat: photo(6054534, "DS stories"),
  yellow: photo(6749418, "Engin Akyurt", tinted("Orange ink made yellow")),
};

export type ClipName = "colour" | "caramel";

export const clips: Record<ClipName, Source> = {
  colour: clip(6720978),
  caramel: clip(6720978, tinted("Coloured ink made brown")),
};

export const otherPictures: Record<string, Source> = {
  croissant: {
    page: "https://polyhaven.com/a/croissant",
    by: "Dario Barresi and Greg Zaal",
    licence: "CC0",
    changed: "Made smaller for phones",
  },
  "label/pack": {
    page: null,
    by: null,
    licence: "own",
    changed: "Made by us. The cocoa beans on it are the real photo.",
  },
  "label/sample": { page: null, by: null, licence: "own", changed: "Our sample label" },
};

/**
 * What the photo shows: the ingredient itself, what it is made from, or what
 * it does in food. The screen says so when it is not the ingredient itself.
 */
export type Shows = "itself" | "source" | "job";

/** By the "slug" of the record. */
export const ingredientPhotos: Record<string, { name: PhotoName; shows: Shows }> = {
  "caramel-iv": { name: "caramel", shows: "job" },
  "cocoa-solids": { name: "cocoa", shows: "source" },
  lecithin: { name: "oilwater", shows: "job" },
  "milk-solids": { name: "milk", shows: "source" },
  peanut: { name: "peanut", shows: "itself" },
  "refined-wheat-flour": { name: "flour", shows: "itself" },
  salt: { name: "salt", shows: "itself" },
  "sodium-bicarbonate": { name: "bread", shows: "job" },
  "soy-lecithin": { name: "soy", shows: "source" },
  sugar: { name: "sugar", shows: "itself" },
  tartrazine: { name: "yellow", shows: "job" },
  "whole-wheat-flour": { name: "atta", shows: "itself" },
};

/** Null: there is no photo that shows it, so the screen shows its formula. */
export const allergenPhotos: Record<AllergenGroup, PhotoName | null> = {
  GLUTEN_CEREAL: "wheat",
  CRUSTACEAN: "prawns",
  MILK: "milk",
  EGG: "eggs",
  FISH: "fish",
  NUT: "peanut",
  SOY: "soy",
  SULPHITE: null,
};

export const photoFile = (name: PhotoName, width: 160 | 480 | 900 | 1600) =>
  `/pictures/${name}-${width}.webp`;
export const cutoutFile = (name: string) => `/pictures/cutouts/${name}.webp`;
export const clipFile = (name: ClipName) => `/pictures/clips/${name}.mp4`;
export const clipStill = (name: ClipName) => `/pictures/clips/${name}.jpg`;

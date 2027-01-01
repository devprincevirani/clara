/**
 * The places where Clara looks for an ingredient that is not in our records:
 * governments, the United Nations and public health institutes. Nothing else.
 * What each one is stands in the messages, under result.looking.places. How Clara
 * searches it is in src/features/ingredients/find/places.
 */
export const lookupPlaces = [
  { id: "fssai", name: "FSSAI" },
  { id: "jecfa", name: "WHO and FAO" },
  { id: "codex", name: "Codex" },
  { id: "medlineplus", name: "MedlinePlus" },
  { id: "nccih", name: "NCCIH" },
  { id: "fsanz", name: "FSANZ" },
  { id: "efsa", name: "EFSA" },
] as const;

export type LookupPlaceId = (typeof lookupPlaces)[number]["id"];

/** A place that we no longer use keeps its id as its name. */
export const placeName = (id: string) =>
  lookupPlaces.find((place) => place.id === id)?.name ?? id;

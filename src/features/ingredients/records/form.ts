import type { AdditiveClass } from "@/config/additive-classes";
import type { AllergenGroup, IngredientKind } from "@/generated/prisma/enums";
import type { StaffRecord } from "./repository";

/** What the form holds while somebody types. Empty text means "nothing". */
export type RecordForm = {
  /** The name shoppers see, for example "Refined wheat flour (maida)". */
  displayName: string;
  kind: IngredientKind | null;
  insNumber: string;
  functionalClasses: AdditiveClass[];
  isAddedSugar: boolean;
  allergens: AllergenGroup[];
  /** Other names on labels. The name above is added by itself. */
  names: string[];
  /** The address name of the general record, for example "lecithin". */
  variantOf: string | null;
  explanation: string;
  purpose: string;
  caution: string;
  sources: RecordFormSource[];
};

export type RecordFormSource = {
  publisher: string;
  title: string;
  url: string;
  section: string;
};

export type RecordProblem =
  | "missing"
  | "long"
  /** A word such as "safe" that judges the food. */
  | "verdict"
  /** Not an INS number. */
  | "number"
  /** Not an https address. */
  | "address"
  | "wrong";

/** One problem for each field. "sources.0" is the first source. */
export type RecordErrors = Partial<
  Record<keyof RecordForm | `sources.${number}` | "form", RecordProblem>
>;

/** A new record, for example for a word that Clara did not know. */
export const emptyForm = (name = ""): RecordForm => ({
  displayName: name,
  kind: null,
  insNumber: "",
  functionalClasses: [],
  isAddedSugar: false,
  allergens: [],
  names: name ? [name] : [],
  variantOf: null,
  explanation: "",
  purpose: "",
  caution: "",
  sources: [],
});

export const toForm = (record: StaffRecord): RecordForm => ({
  displayName: record.displayName,
  kind: record.kind,
  insNumber: record.insNumber ?? "",
  functionalClasses: record.functionalClasses,
  isAddedSugar: record.isAddedSugar,
  allergens: record.allergens,
  names: record.names,
  variantOf: record.variantOf?.slug ?? null,
  explanation: record.explanation,
  purpose: record.purpose ?? "",
  caution: record.caution ?? "",
  sources: record.sources.map(({ publisher, title, url, section }) => ({
    publisher,
    title,
    url,
    section,
  })),
});

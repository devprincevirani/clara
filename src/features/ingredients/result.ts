import type { AdditiveClass } from "@/config/additive-classes";
import type {
  AllergenGroup,
  FactKind,
  IngredientKind,
  ReviewStatus,
} from "@/generated/prisma/enums";
import type { LabelStatement } from "./parse-list";

/** A place in an official document or on an official page. */
export type FactSource = {
  publisher: string;
  title: string;
  url: string;
  section: string;
};

export type { FactKind };

/** One thing that we say about an ingredient. */
export type IngredientFact = {
  kind: FactKind;
  text: string;
  /** Only for AVOID: the people, in a few words. */
  who: string | null;
  /** Only for LIMIT: milligrams a day for each kilogram of body weight. */
  mgPerKg: number | null;
  /** The exact words of the source. Null when a person wrote the text. */
  quote: string | null;
  /** Null when only the record as a whole names its sources. */
  source: FactSource | null;
};

/** Everything the details screen shows about one ingredient. */
export type IngredientDetails = {
  id: string;
  /** The same on every computer, unlike the id. Pictures are found by it. */
  slug: string;
  kind: IngredientKind;
  displayName: string;
  insNumber: string | null;
  functionalClasses: AdditiveClass[];
  allergens: AllergenGroup[];
  isAddedSugar: boolean;
  facts: IngredientFact[];
  status: ReviewStatus;
  /** Date as text, for example "2026-12-29T10:00:00.000Z". */
  verifiedAt: string | null;
  /** AI found at least a part of it, and no person has checked it yet. */
  foundByAi: boolean;
  /** Who we asked for warnings. Null: nobody has looked for them yet. */
  lookedIn: string[] | null;
  sources: FactSource[];
};

/** One ingredient of the label, with links to records instead of copies. */
export type ResultItem = {
  /** Place on the label: "0" is the first item, "3.1" is inside the fourth. */
  key: string;
  /** Exactly as on the label. */
  text: string;
  name: string;
  /** Only when the label gives it, for example 62. */
  percent: number | null;
  status:
    | "matched"
    | "conflict"
    | "suggestion"
    | "group"
    /** Not in our records. Clara looks in official sources at this moment. */
    | "looking"
    | "unknown";
  /** Only when unknown: we have looked in the official sources. */
  searched: boolean;
  ingredientIds: string[];
  /** The job the label gives it, for example "Emulsifier (INS 322)". */
  labelClass: AdditiveClass | null;
  /** Known from the record, or because the name itself says it. */
  allergens: AllergenGroup[];
  parts: ResultItem[];
};

export type LabelResult = {
  items: ResultItem[];
  statements: Pick<LabelStatement, "kind" | "text">[];
  details: Record<string, IngredientDetails>;

  /** Number of ingredients, counting those inside a group and not the group. */
  ingredientCount: number;
  allergens: {
    /** Named by an ingredient or by a "Contains" sentence on the label. */
    present: {
      group: AllergenGroup;
      foundIn: string[];
      declaredOnLabel: boolean;
    }[];
    /** Named only by a "May contain" sentence. */
    possible: AllergenGroup[];
  };

  // The lists below hold keys of items, each ingredient once, in label order.
  /** Every ingredient, also the ones we do not know. */
  ingredients: string[];
  addedSugars: string[];
  additives: string[];
  cautions: string[];
  /** Items the user should compare with the pack. */
  toCheck: string[];
  /** Items we are looking up now. */
  looking: string[];
  /** Items we cannot explain. */
  unknown: string[];
};

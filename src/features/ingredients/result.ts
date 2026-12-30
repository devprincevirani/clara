import type { AdditiveClass } from "@/config/additive-classes";
import type {
  AllergenGroup,
  IngredientKind,
  ReviewStatus,
} from "@/generated/prisma/enums";
import type { LabelStatement } from "./parse-list";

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
  explanation: string;
  purpose: string | null;
  caution: string | null;
  status: ReviewStatus;
  /** Date as text, for example "2026-12-29T10:00:00.000Z". */
  verifiedAt: string | null;
  sources: { publisher: string; title: string; url: string; section: string }[];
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
  status: "matched" | "conflict" | "suggestion" | "group" | "unknown";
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
  /** Items we cannot explain. */
  unknown: string[];
};

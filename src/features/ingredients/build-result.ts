import type { AdditiveClass } from "@/config/additive-classes";
import type { AllergenGroup } from "@/generated/prisma/enums";
import { factsOf } from "./facts";
import type { MatchedItem, MatchedLabel } from "./match";
import { normalizeName } from "./normalize";
import type { IngredientDetails, LabelResult, ResultItem } from "./result";

export function matchedIds({ match }: MatchedItem): string[] {
  if (match.status === "matched") return [match.ingredient.id];
  return "ingredients" in match ? match.ingredients.map(({ id }) => id) : [];
}

/** The unknown names that Clara looks up now, and those she has looked up. */
export type Lookups = {
  looking: ReadonlySet<string>;
  searched: ReadonlySet<string>;
};

const noLookups: Lookups = { looking: new Set(), searched: new Set() };

function toResultItem(
  item: MatchedItem,
  key: string,
  lookups: Lookups,
  labelClass: AdditiveClass | null = null,
): ResultItem {
  const ownClass =
    item.match.status === "group" ? item.match.additiveClass : null;
  const unknown = item.match.status === "unknown";
  const normalized = normalizeName(item.name);
  return {
    key,
    text: item.text,
    name: item.name,
    percent: item.percent,
    status: unknown && lookups.looking.has(normalized) ? "looking" : item.match.status,
    searched: unknown && lookups.searched.has(normalized),
    ingredientIds: matchedIds(item),
    labelClass: ownClass ?? labelClass,
    allergens: item.allergens.map(({ group }) => group),
    parts: item.parts.map((part, index) =>
      toResultItem(part, `${key}.${index}`, lookups, ownClass ?? labelClass),
    ),
  };
}

/** Every item of the label, also those inside other items. */
export function allItems<T extends { parts: T[] }>(items: T[]): T[] {
  return items.flatMap((item) => [item, ...allItems(item.parts)]);
}

/** A group stands for its parts, so it is not an ingredient itself. */
const isIngredient = (item: ResultItem) =>
  item.status !== "group" || item.parts.length === 0;

/**
 * Turns matches into the result. Every fact comes from a record in "details"
 * or from the label itself. AI writes nothing here.
 */
export function buildResult(
  label: MatchedLabel,
  details: Record<string, IngredientDetails>,
  lookups: Lookups = noLookups,
): LabelResult {
  const items = label.items.map((item, index) =>
    toResultItem(item, `${index}`, lookups),
  );
  const ingredients = allItems(items).filter(isIngredient);

  const present = new Map<
    AllergenGroup,
    { foundIn: Set<string>; declaredOnLabel: boolean }
  >();
  const presentEntry = (group: AllergenGroup) => {
    const entry = present.get(group) ?? {
      foundIn: new Set<string>(),
      declaredOnLabel: false,
    };
    present.set(group, entry);
    return entry;
  };
  for (const item of allItems(label.items)) {
    for (const { group } of item.allergens) {
      presentEntry(group).foundIn.add(item.name);
    }
  }
  for (const statement of label.statements) {
    if (statement.kind !== "contains") continue;
    for (const { group } of statement.allergens) {
      presentEntry(group).declaredOnLabel = true;
    }
  }
  const possible = new Set(
    label.statements
      .filter(({ kind }) => kind === "may-contain")
      .flatMap(({ allergens }) => allergens.map(({ group }) => group))
      .filter((group) => !present.has(group)),
  );

  /** The records found on the label, each one once, in label order. */
  const found = new Map<string, ResultItem>();
  for (const item of ingredients) {
    const id = item.ingredientIds[0];
    if (item.status === "matched" && id && !found.has(id)) found.set(id, item);
  }
  /** The same record twice, or the same unknown name twice, is one ingredient. */
  const once = new Map<string, string>();
  for (const item of ingredients) {
    const id = item.status === "matched" ? item.ingredientIds[0] : undefined;
    const same = id ?? `${item.status} ${item.name.toLowerCase()}`;
    if (!once.has(same)) once.set(same, item.key);
  }
  const keysWhere = (test: (record: IngredientDetails) => boolean) =>
    [...found].flatMap(([id, { key }]) => {
      const record = details[id];
      return record && test(record) ? [key] : [];
    });
  const keysOf = (...statuses: ResultItem["status"][]) =>
    ingredients
      .filter(({ status }) => statuses.includes(status))
      .map(({ key }) => key);

  return {
    items,
    statements: label.statements.map(({ kind, text }) => ({ kind, text })),
    details,
    ingredientCount: ingredients.length,
    allergens: {
      present: [...present].map(([group, { foundIn, declaredOnLabel }]) => ({
        group,
        foundIn: [...foundIn],
        declaredOnLabel,
      })),
      possible: [...possible],
    },
    ingredients: [...once.values()],
    addedSugars: keysWhere((record) => record.isAddedSugar),
    additives: keysWhere((record) => record.kind === "ADDITIVE"),
    cautions: keysWhere((record) => factsOf(record, "CAUTION").length > 0),
    toCheck: keysOf("conflict", "suggestion"),
    looking: keysOf("looking"),
    // A class without an ingredient, such as only "Emulsifier", is unknown too.
    unknown: keysOf("unknown", "group"),
  };
}

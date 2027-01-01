import type { AdditiveClass } from "@/config/additive-classes";
import { foodCategories } from "@/config/food-categories";
import type { AllergenGroup } from "@/generated/prisma/enums";
import { findAllergenWords } from "./allergen-words";
import { findClassHeading } from "./class-heading";
import { isCloseSpelling } from "./close-spelling";
import { extractInsNumbers } from "./ins-number";
import { normalizeName } from "./normalize";
import {
  parseLabel,
  type LabelItem,
  type LabelStatement,
} from "./parse-list";

/** The part of a database record that matching needs. */
export type KnownIngredient = {
  id: string;
  slug: string;
  name: string;
  insNumber: string | null;
  allergens: AllergenGroup[];
  variantOfId: string | null;
};

export type IngredientIndex = {
  byName: ReadonlyMap<string, KnownIngredient>;
  byNumber: ReadonlyMap<string, KnownIngredient>;
};

export type Match =
  /** Found by its exact name or number. */
  | { status: "matched"; by: "name" | "number"; ingredient: KnownIngredient }
  /** The name and the number on the label belong to different records. */
  | { status: "conflict"; ingredients: KnownIngredient[] }
  /** Not found, but the spelling is close. The user has to confirm it. */
  | { status: "suggestion"; ingredients: KnownIngredient[] }
  /** A heading or a mixture. Its parts are the ingredients. */
  | { status: "group"; additiveClass: AdditiveClass | null }
  | { status: "unknown" };

/** "word" is set when the label itself names the allergen. */
export type AllergenFinding = { group: AllergenGroup; word: string | null };

export type MatchedItem = {
  text: string;
  name: string;
  percent: number | null;
  match: Match;
  allergens: AllergenFinding[];
  parts: MatchedItem[];
};

export type MatchedStatement = LabelStatement & {
  allergens: AllergenFinding[];
};

export type MatchedLabel = {
  items: MatchedItem[];
  statements: MatchedStatement[];
};

export function buildIngredientIndex(
  records: (KnownIngredient & {
    aliases: { alias: string; normalized: string }[];
  })[],
): IngredientIndex {
  const byName = new Map<string, KnownIngredient>();
  const byNumber = new Map<string, KnownIngredient>();

  for (const { aliases, ...ingredient } of records) {
    if (ingredient.insNumber) byNumber.set(ingredient.insNumber, ingredient);
    for (const { alias, normalized } of aliases) {
      byName.set(normalized, ingredient);
      // An alias such as "INS 322" adds a second number to a record.
      const { rest, numbers } = extractInsNumbers(alias);
      if (!rest && numbers[0]) byNumber.set(numbers[0].number, ingredient);
    }
  }
  return { byName, byNumber };
}

/** The same record, or one is a kind of the other. */
function agree(a: KnownIngredient, b: KnownIngredient) {
  return a.id === b.id || a.variantOfId === b.id || b.variantOfId === a.id;
}

function joinFindings(...lists: AllergenFinding[][]): AllergenFinding[] {
  const byGroup = new Map<AllergenGroup, AllergenFinding>();
  for (const finding of lists.flat()) {
    const current = byGroup.get(finding.group);
    if (!current || (!current.word && finding.word)) {
      byGroup.set(finding.group, finding);
    }
  }
  return [...byGroup.values()];
}

function recordAllergens(match: Match): AllergenFinding[] {
  const ingredients =
    match.status === "matched"
      ? [match.ingredient]
      : match.status === "conflict"
        ? match.ingredients
        : [];
  return ingredients.flatMap((ingredient) =>
    ingredient.allergens.map((group) => ({ group, word: null })),
  );
}

function matchNumber(number: string, index: IngredientIndex): Match {
  const ingredient = index.byNumber.get(number);
  return ingredient
    ? { status: "matched", by: "number", ingredient }
    : { status: "unknown" };
}

function matchName(name: string, index: IngredientIndex): Match {
  const normalized = normalizeName(name);
  const ingredient = index.byName.get(normalized);
  if (ingredient) return { status: "matched", by: "name", ingredient };

  const additiveClass = findClassHeading(name);
  if (additiveClass) return { status: "group", additiveClass };

  const close = new Set<KnownIngredient>();
  for (const [known, candidate] of index.byName) {
    if (isCloseSpelling(normalized, known)) close.add(candidate);
  }
  return close.size > 0
    ? { status: "suggestion", ingredients: [...close].slice(0, 3) }
    : { status: "unknown" };
}

function makeItem(
  item: Pick<LabelItem, "text" | "name" | "percent">,
  match: Match,
  parts: MatchedItem[] = [],
  extraAllergens: AllergenFinding[] = [],
): MatchedItem {
  return {
    text: item.text,
    name: item.name,
    percent: item.percent,
    match,
    allergens: joinFindings(
      recordAllergens(match),
      findAllergenWords(item.name),
      extraAllergens,
    ),
    parts,
  };
}

/** "Salt and sugar": two ingredients, but only when we know both of them. */
function splitPair(name: string, index: IngredientIndex): MatchedItem[] {
  const halves = name.split(/\s+(?:and|&)\s+|\s*[&/]\s*/i).filter(Boolean);
  if (halves.length < 2) return [];

  const parts = halves.map((half) =>
    makeItem(
      { text: half, name: half, percent: null },
      matchName(half, index),
    ),
  );
  return parts.every((part) => part.match.status === "matched") ? parts : [];
}

/** "Edible vegetable oils" is a heading when the oil itself follows it. */
function isFoodCategory(name: string) {
  const normalized = normalizeName(name);
  return foodCategories.some(
    (category) => normalized === category || normalized === `${category}s`,
  );
}

function allNames(item: LabelItem): string {
  return [item.name, ...item.parts.map(allNames)].join(" ");
}

function matchItem(item: LabelItem, index: IngredientIndex): MatchedItem {
  // The brackets may be part of a known name: "Refined wheat flour (maida)".
  if (item.parts.length > 0) {
    const whole = allNames(item);
    const ingredient = index.byName.get(normalizeName(whole));
    if (ingredient) {
      return makeItem(
        item,
        { status: "matched", by: "name", ingredient },
        [],
        findAllergenWords(whole),
      );
    }
  }

  const { rest, numbers } = extractInsNumbers(item.name);
  const inner = item.parts.map((part) => matchItem(part, index));

  // Only one number, such as "INS 330": the number is the ingredient.
  if (!rest && numbers.length === 1) {
    return combine(item, matchNumber(numbers[0]!.number, index), inner, index);
  }

  const numberParts = numbers.map(({ number, text }) =>
    makeItem({ text, name: text, percent: null }, matchNumber(number, index)),
  );
  const own: Match = rest
    ? matchName(rest, index)
    : { status: "group", additiveClass: null };
  return combine(item, own, [...numberParts, ...inner], index);
}

/** "INS 420" and nothing else. */
function isBareNumber(name: string) {
  const { rest, numbers } = extractInsNumbers(name);
  return !rest && numbers.length === 1;
}

/** Brings together what the name says and what the brackets say. */
function combine(
  item: LabelItem,
  own: Match,
  parts: MatchedItem[],
  index: IngredientIndex,
): MatchedItem {
  if (own.status === "matched") {
    let ingredient = own.ingredient;
    const others: KnownIngredient[] = [];
    const kept: MatchedItem[] = [];
    const agreed: AllergenFinding[] = [];

    for (const part of parts) {
      const { match } = part;
      if (match.status !== "matched" || part.parts.length > 0) {
        kept.push(part);
      } else if (agree(ingredient, match.ingredient)) {
        // The same thing said twice. Keep the more exact record.
        if (match.ingredient.variantOfId === ingredient.id) {
          ingredient = match.ingredient;
        }
        agreed.push(...part.allergens);
      } else if (match.by !== own.by) {
        others.push(match.ingredient);
        agreed.push(...part.allergens);
      } else {
        kept.push(part);
      }
    }

    const match: Match =
      others.length > 0
        ? { status: "conflict", ingredients: [ingredient, ...others] }
        : { ...own, ingredient };
    return makeItem(item, match, kept, agreed);
  }

  if (own.status === "unknown") {
    // "Sorbitol (INS 420)", and we know neither: one ingredient, said twice.
    const [part, ...more] = parts;
    if (part?.match.status === "unknown" && more.length + part.parts.length === 0) {
      if (isBareNumber(part.name)) return makeItem(item, own, [], part.allergens);
      if (isBareNumber(item.name)) {
        return makeItem({ ...item, name: part.name }, own, [], part.allergens);
      }
    }
    const pair = parts.length === 0 ? splitPair(item.name, index) : [];
    const isMixture =
      parts.length >= 2 ||
      (parts.length === 1 && isFoodCategory(item.name)) ||
      parts.some(
        ({ match }) => match.status === "matched" && match.by === "name",
      );
    if (pair.length > 0 || isMixture) {
      const group: Match = { status: "group", additiveClass: null };
      return makeItem(item, group, pair.length > 0 ? pair : parts);
    }
  }
  return makeItem(item, own, parts);
}

/** Reads a label and connects every ingredient with our records. */
export function matchLabel(text: string, index: IngredientIndex): MatchedLabel {
  const label = parseLabel(text);

  // "Contains permitted natural colour (INS 160b)" names an ingredient, not an
  // allergen, so it goes back to the list.
  const items = [...label.items];
  const statements: MatchedStatement[] = [];
  for (const statement of label.statements) {
    const allergens =
      statement.kind === "does-not-contain"
        ? []
        : findAllergenWords(statement.text);
    if (statement.kind === "contains" && allergens.length === 0) {
      const list = statement.text.replace(/^.*?\bcontains?\b[\s:\-–]*/i, "");
      items.push(...parseLabel(list).items);
    } else {
      statements.push({ ...statement, allergens });
    }
  }

  return { items: items.map((item) => matchItem(item, index)), statements };
}

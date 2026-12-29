/**
 * Shows how Clara understands an ingredient list. For trying things out:
 * npm run try -- "Sugar, Soya lecithin (INS 322)"
 */
import { existsSync } from "node:fs";
import { matchLabel, type MatchedItem } from "@/features/ingredients/match";
import { loadIngredientIndex } from "@/features/ingredients/repository";
import { createPrismaClient } from "@/lib/prisma-client";

function describe({ match }: MatchedItem): string {
  const names = (list: { name: string }[]) =>
    list.map(({ name }) => name).join(" or ");

  switch (match.status) {
    case "matched":
      return `${match.ingredient.name}  (found by ${match.by})`;
    case "conflict":
      return `PLEASE CHECK: the name and number do not agree: ${names(match.ingredients)}`;
    case "suggestion":
      return `Did you mean ${names(match.ingredients)}?`;
    case "group":
      return "contains:";
    case "unknown":
      return "Not enough information";
  }
}

function print(item: MatchedItem, depth = 0) {
  const allergens = item.allergens.map((a) => a.group).join(", ");
  console.log(
    `${"   ".repeat(depth)}- ${item.name || item.text} -> ${describe(item)}` +
      (allergens ? `  [allergen: ${allergens}]` : ""),
  );
  item.parts.forEach((part) => print(part, depth + 1));
}

const text = process.argv.slice(2).join(" ");
if (!text) throw new Error('Use: npm run try -- "Sugar, Salt"');
if (existsSync(".env")) process.loadEnvFile(".env");

const db = createPrismaClient(process.env.DATABASE_URL ?? "");
try {
  const { items, statements } = matchLabel(text, await loadIngredientIndex(db));
  items.forEach((item) => print(item));
  for (const { kind, text: said, allergens } of statements) {
    console.log(
      `* ${kind}: "${said}"  [${allergens.map((a) => a.group).join(", ") || "no allergen named"}]`,
    );
  }
} finally {
  await db.$disconnect();
}

import type { AdditiveClass } from "@/config/additive-classes";
import { routing } from "@/i18n/routing";
import type { Database, Transaction } from "@/lib/prisma-client";
import { buildIngredientIndex } from "./match";
import { placeName } from "@/config/lookup-places";
import type { Prisma } from "@/generated/prisma/client";
import type { IngredientDetails, IngredientFact } from "./result";

/** Loads what matching needs from every record. */
export async function loadIngredientIndex(db: Database | Transaction) {
  const records = await db.ingredient.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      insNumber: true,
      allergens: true,
      variantOfId: true,
      aliases: { select: { alias: true, normalized: true } },
    },
  });
  return buildIngredientIndex(records);
}

/** Loads what the shopper reads, in their language or else in English. */
export const factFields = {
  kind: true,
  text: true,
  who: true,
  mgPerKg: true,
  quote: true,
  source: { select: { publisher: true, title: true, url: true, section: true } },
} satisfies Prisma.IngredientFactSelect;

export async function loadIngredientDetails(
  db: Database,
  ids: string[],
  locale: string,
): Promise<Record<string, IngredientDetails>> {
  const languages = { locale: { in: [locale, routing.defaultLocale] } };
  const records = await db.ingredient.findMany({
    where: { id: { in: ids } },
    include: {
      texts: { where: languages },
      facts: {
        where: languages,
        orderBy: { id: "asc" },
        select: { ...factFields, locale: true },
      },
      sources: { orderBy: { id: "asc" } },
    },
  });

  return Object.fromEntries(
    records.flatMap((record): [string, IngredientDetails][] => {
      const text =
        record.texts.find((row) => row.locale === locale) ?? record.texts[0];
      if (!text) return [];

      return [
        [
          record.id,
          {
            id: record.id,
            slug: record.slug,
            kind: record.kind,
            displayName: text.displayName,
            insNumber: record.insNumber,
            // Checked against the same list before a record is stored.
            functionalClasses: record.functionalClasses as AdditiveClass[],
            allergens: record.allergens,
            isAddedSugar: record.isAddedSugar,
            facts: record.facts
              .filter((fact) => fact.locale === text.locale)
              .map(({ kind, text, who, mgPerKg, quote, source }): IngredientFact => ({
                kind,
                text,
                who,
                mgPerKg,
                quote,
                source,
              })),
            status: record.status,
            verifiedAt: record.verifiedAt?.toISOString() ?? null,
            foundByAi: record.foundByAi && record.status === "UNVERIFIED",
            lookedIn: record.lookedIn.length > 0 ? record.lookedIn.map(placeName) : null,
            sources: record.sources.map(({ publisher, title, url, section }) => ({
              publisher,
              title,
              url,
              section,
            })),
          },
        ],
      ];
    }),
  );
}

/** Adds names to the to-do list, or counts them again. */
export async function saveUnknownNames(
  db: Database,
  names: { normalized: string; sample: string }[],
) {
  // A shopper waits for this, so the names go to the database at the same time.
  await Promise.all(
    names.map(({ normalized, sample }) =>
      db.unknownIngredient.upsert({
        where: { normalized },
        create: { normalized, sample },
        update: { timesSeen: { increment: 1 } },
      }),
    ),
  );
}

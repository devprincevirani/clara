import type { Database } from "@/lib/prisma-client";
import { normalizeName } from "./normalize";
import type { IngredientRecord } from "./record";

/** All names of a record, without repeats after normalizing. */
export function recordAliases(record: IngredientRecord) {
  const aliases = new Map<string, string>();
  for (const alias of [record.name, ...record.aliases]) {
    const normalized = normalizeName(alias);
    if (!aliases.has(normalized)) aliases.set(normalized, alias);
  }
  return [...aliases].map(([normalized, alias]) => ({ alias, normalized }));
}

/**
 * Adds the records that are not in the database yet. A record that is already
 * there is never changed, because a person may have edited or checked it.
 * Either every new record is added or none.
 */
export async function importRecords(db: Database, records: IngredientRecord[]) {
  return db.$transaction(async (tx) => {
    const existing = await tx.ingredient.findMany({
      where: { slug: { in: records.map((record) => record.slug) } },
      select: { slug: true },
    });
    const known = new Set(existing.map(({ slug }) => slug));
    const added = records.filter((record) => !known.has(record.slug));

    const variants = new Map<string, string>();

    for (const record of added) {
      const { texts, sources, variantOf, ...fields } = record;
      if (variantOf) variants.set(record.slug, variantOf);

      await tx.ingredient.create({
        data: {
          ...fields,
          aliases: { create: recordAliases(record) },
          texts: {
            create: Object.entries(texts).map(([locale, text]) => ({
              locale,
              ...text,
            })),
          },
          sources: {
            create: sources.map((source) => ({
              ...source,
              accessedAt: new Date(source.accessedAt),
            })),
          },
        },
      });
    }

    // Connect variants last, when every record they can point to exists.
    for (const [slug, general] of variants) {
      await tx.ingredient.update({
        where: { slug },
        data: { variantOf: { connect: { slug: general } } },
      });
    }
    return { added: added.length, skipped: known.size };
  });
}

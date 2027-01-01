import type { Database } from "@/lib/prisma-client";
import { toFacts } from "./facts";
import { recordAliases, type IngredientRecord } from "./record";
import { findTaken } from "./records/taken";
import { refreshUnknown } from "./records/unknown";

/**
 * Prisma stops after 5 seconds. From a computer far from the database every
 * message takes a moment, and this import sends more than a hundred.
 */
const patience = { maxWait: 10_000, timeout: 60_000 };

export type ImportResult = {
  added: number;
  /** Already there, with the same slug. */
  skipped: number;
  /** Not added, because another record already has this name or number. */
  taken: { slug: string; value: string; by: string }[];
};

/**
 * Adds the records that are not in the database yet. A record that is already
 * there is never changed, because a person may have edited or checked it. The
 * same is true when staff wrote a record with one of these names themselves.
 * Either every other new record is added or none.
 */
export async function importRecords(
  db: Database,
  records: IngredientRecord[],
): Promise<ImportResult> {
  return db.$transaction(async (tx) => {
    const existing = await tx.ingredient.findMany({
      where: { slug: { in: records.map((record) => record.slug) } },
      select: { slug: true },
    });
    const known = new Set(existing.map(({ slug }) => slug));
    const added: IngredientRecord[] = [];
    const taken: ImportResult["taken"] = [];
    const isTaken = await findTaken(tx);
    for (const record of records) {
      if (known.has(record.slug)) continue;
      const answer = isTaken(record, null);
      if (answer) taken.push({ slug: record.slug, value: answer.value, by: answer.by });
      else added.push(record);
    }

    const variants = new Map<string, string>();

    for (const record of added) {
      const { texts, sources, variantOf, ...fields } = record;
      if (variantOf) variants.set(record.slug, variantOf);

      await tx.ingredient.create({
        data: {
          ...fields,
          aliases: { create: recordAliases(record) },
          texts: {
            create: Object.entries(texts).map(([locale, { displayName }]) => ({
              locale,
              displayName,
            })),
          },
          facts: {
            create: Object.entries(texts).flatMap(([locale, text]) =>
              toFacts(text).flatMap(({ kind, text }) => (text ? [{ locale, kind, text }] : [])),
            ),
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
    const left = new Set(taken.map(({ slug }) => slug));
    for (const [slug, general] of variants) {
      if (left.has(general)) continue;
      await tx.ingredient.update({
        where: { slug },
        data: { variantOf: { connect: { slug: general } } },
      });
    }
    if (added.length > 0) await refreshUnknown(tx);
    return { added: added.length, skipped: known.size, taken };
  }, patience);
}

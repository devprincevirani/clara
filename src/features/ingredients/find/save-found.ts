import { routing } from "@/i18n/routing";
import type { Database, Transaction } from "@/lib/prisma-client";
import { isUniqueError } from "@/lib/prisma-errors";
import type { KnownIngredient } from "../match";
import { normalizeName } from "../normalize";
import { recordAliases } from "../record";
import { freeSlug, toSlug } from "../records/slug";
import { lockUnknown, refreshUnknown } from "../records/unknown";
import { loadIngredientIndex } from "../repository";
import type { UnknownName } from "../unknown-names";
import type { FoundRecord } from "./write-record";

/** AI writes in this language. Others come later as extra rows. */
const locale = routing.defaultLocale;

/** What the official sources call it. */
type Official = Pick<FoundRecord, "aliases" | "insNumber">;

type Index = Awaited<ReturnType<typeof loadIngredientIndex>>;

/** The record that has one of these names or this number already. */
function findKnown({ byName, byNumber }: Index, { aliases, insNumber }: Official) {
  const named = aliases.map((alias) => byName.get(normalizeName(alias)));
  return named.find(Boolean) ?? (insNumber ? byNumber.get(insNumber) : undefined) ?? null;
}

/**
 * The label uses another name for a record that AI wrote, so the record gets that
 * name too. A record of a person stays as it is: only a person may change it.
 */
async function addNameTo(tx: Transaction, { id }: KnownIngredient, { sample, normalized }: UnknownName) {
  const { count } = await tx.ingredient.updateMany({
    where: { id, foundByAi: true, status: "UNVERIFIED" },
    data: { updatedAt: new Date() },
  });
  if (count === 0) return "taken";
  await tx.ingredientAlias.create({ data: { ingredientId: id, alias: sample, normalized } });
  await refreshUnknown(tx);
  return "known";
}

/** "known": the name now leads to a record that we had. "taken": a person decides. */
export type KnownAnswer = "known" | "taken" | null;

/** Asked before the AI, because a record that we have needs no AI. */
export function joinKnown(db: Database, word: UnknownName, official: Official): Promise<KnownAnswer> {
  return db.$transaction(async (tx) => {
    await lockUnknown(tx);
    const known = findKnown(await loadIngredientIndex(tx), official);
    return known && addNameTo(tx, known, word);
  });
}

/** Saves a new record of AI. Everything is saved or nothing. */
export async function saveFound(
  db: Database,
  word: UnknownName,
  record: FoundRecord,
): Promise<"saved" | "known" | "taken"> {
  const { name, displayName, aliases, facts, ...fields } = record;
  try {
    return await db.$transaction(async (tx) => {
      await lockUnknown(tx);
      // Somebody on the team may have answered this word in the meantime.
      const row = await tx.unknownIngredient.findUnique({
        where: { normalized: word.normalized },
        select: { status: true },
      });
      if (row?.status !== "NEW") return "taken";
      const index = await loadIngredientIndex(tx);
      const known = findKnown(index, record);
      if (known) return addNameTo(tx, known, word);

      const { id } = await tx.ingredient.create({
        data: {
          ...fields,
          name,
          slug: await freeSlug(tx, toSlug(name)),
          foundByAi: true,
          aliases: { create: recordAliases({ name, aliases }) },
          texts: { create: { locale, displayName } },
        },
      });
      // Two facts of one page share its row.
      const sources = new Map<string, string>();
      for (const { source, ...fact } of facts) {
        const key = source && `${source.url} ${source.section}`;
        let sourceId = key ? (sources.get(key) ?? null) : null;
        if (source && key && !sourceId) {
          const row = await tx.ingredientSource.create({
            data: { ingredientId: id, ...source, accessedAt: new Date() },
          });
          sourceId = row.id;
          sources.set(key, row.id);
        }
        await tx.ingredientFact.create({ data: { ingredientId: id, locale, ...fact, sourceId } });
      }
      await refreshUnknown(tx);
      return "saved";
    });
  } catch (error) {
    if (isUniqueError(error)) return "taken";
    throw error;
  }
}

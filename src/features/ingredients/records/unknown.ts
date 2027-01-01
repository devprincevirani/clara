import type { Database, Transaction } from "@/lib/prisma-client";
import { matchLabel } from "../match";
import { normalizeName } from "../normalize";
import { loadIngredientIndex } from "../repository";
import { unknownNames } from "../unknown-names";
import { notChecked } from "./not-checked";
import { findTaken, type Taken } from "./taken";

/** The words that nobody has answered yet, the most seen one first. */
export function listUnknown(db: Database) {
  return db.unknownIngredient.findMany({
    where: { status: "NEW" },
    orderBy: [{ timesSeen: "desc" }, { lastSeenAt: "desc" }, { id: "asc" }],
    select: { id: true, sample: true, timesSeen: true },
  });
}

export type UnknownWord = Awaited<ReturnType<typeof listUnknown>>[number];

/**
 * One change at a time, until it is saved. Otherwise a word that somebody answers
 * at this moment looks unanswered here, and would come back.
 */
export const lockUnknown = (tx: Transaction) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('unknown words'))`;

/**
 * Looks again at every word of the list. A word that Clara knows now is done,
 * and a word whose record is gone comes back. Words that a person called "not
 * an ingredient" stay away.
 */
export async function refreshUnknown(tx: Transaction) {
  await lockUnknown(tx);
  const index = await loadIngredientIndex(tx);
  const words = await tx.unknownIngredient.findMany({
    where: { status: { not: "IGNORED" } },
    select: { id: true, sample: true, normalized: true, status: true },
  });
  const known: string[] = [];
  const back: string[] = [];
  for (const { id, sample, normalized, status } of words) {
    const isKnown =
      index.byName.has(normalized) ||
      unknownNames(matchLabel(sample, index)).length === 0;
    if (isKnown && status === "NEW") known.push(id);
    if (!isKnown && status === "ADDED") back.push(id);
  }
  for (const [ids, status] of [[known, "ADDED"], [back, "NEW"]] as const) {
    if (ids.length === 0) continue;
    await tx.unknownIngredient.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });
  }
}

/**
 * A person says that the word is no ingredient. Labels may still show it.
 * False: somebody else has already answered this word.
 */
export async function ignoreWord(db: Database, id: string) {
  const { count } = await db.unknownIngredient.updateMany({
    where: { id, status: "NEW" },
    data: { status: "IGNORED" },
  });
  return count > 0;
}

export async function restoreWord(db: Database, id: string) {
  await db.$transaction(async (tx) => {
    await tx.unknownIngredient.updateMany({
      where: { id, status: "IGNORED" },
      data: { status: "NEW" },
    });
    await refreshUnknown(tx);
  });
}

export type NameAnswer = { status: "added" } | { status: "missing" } | Taken;

/**
 * The word is another name for a record. This changes the record, so a person
 * has to check it again.
 */
export async function addName(
  db: Database,
  { slug, wordId }: { slug: string; wordId: string },
): Promise<NameAnswer> {
  return db.$transaction(async (tx) => {
    const record = await tx.ingredient.findUnique({ where: { slug } });
    const word = await tx.unknownIngredient.findUnique({ where: { id: wordId } });
    if (!record || word?.status !== "NEW") return { status: "missing" };

    const { sample, normalized } = word;
    const taken = (await findTaken(tx))({ slug, name: sample, aliases: [] }, record.id);
    if (taken) return taken;

    await tx.ingredient.update({
      where: { slug },
      data: {
        ...notChecked,
        aliases: {
          upsert: {
            where: { normalized },
            create: { alias: sample, normalized },
            update: {},
          },
        },
      },
    });
    await refreshUnknown(tx);
    return { status: "added" };
  });
}

/** Takes that name away again. The word goes back to the list. */
export async function removeName(
  db: Database,
  { slug, wordId }: { slug: string; wordId: string },
) {
  await db.$transaction(async (tx) => {
    const word = await tx.unknownIngredient.findUnique({ where: { id: wordId } });
    const record = await tx.ingredient.findUnique({ where: { slug } });
    if (!word || !record) return;
    // The main name of a record always stays.
    if (normalizeName(record.name) === word.normalized) return;
    await tx.ingredient.update({
      where: { slug },
      data: {
        ...notChecked,
        aliases: { deleteMany: { normalized: word.normalized } },
      },
    });
    await refreshUnknown(tx);
  });
}

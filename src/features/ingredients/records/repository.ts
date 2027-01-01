import type { AdditiveClass } from "@/config/additive-classes";
import type { AllergenGroup, FactKind, IngredientKind, ReviewStatus } from "@/generated/prisma/enums";
import { officialSources } from "@/config/sources";
import { routing } from "@/i18n/routing";
import type { Database, Transaction } from "@/lib/prisma-client";
import { isUniqueError } from "@/lib/prisma-errors";
import { toFacts, toTexts } from "../facts";
import { normalizeName } from "../normalize";
import { recordAliases, type IngredientRecord } from "../record";
import { factFields } from "../repository";
import type { IngredientFact } from "../result";
import { notChecked } from "./not-checked";
import { freeSlug } from "./slug";
import { findTaken, type Taken } from "./taken";
import { refreshUnknown } from "./unknown";

/** Staff write in this language. Others come later as extra rows. */
const locale = routing.defaultLocale;

/** One record with everything that staff see and change. */
export type StaffRecord = {
  id: string;
  slug: string;
  /** Changes with every change. Sent back to show which text was read. */
  version: string;
  name: string;
  kind: IngredientKind;
  insNumber: string | null;
  functionalClasses: AdditiveClass[];
  isAddedSugar: boolean;
  allergens: AllergenGroup[];
  /** Every name on labels, the main one first. */
  names: string[];
  /** The general record this one is a kind of. */
  variantOf: { slug: string; name: string } | null;
  displayName: string;
  explanation: string;
  purpose: string | null;
  caution: string | null;
  /** The three texts above, and what AI found. Each with its own source, if it has one. */
  facts: IngredientFact[];
  /** AI wrote it, and nobody has checked it yet. */
  foundByAi: boolean;
  sources: RecordSource[];
  status: ReviewStatus;
  verifiedAt: string | null;
  /** Null when nobody checked it, or that person has left the team. */
  verifiedBy: string | null;
};

export type RecordSource = {
  publisher: string;
  title: string;
  url: string;
  section: string;
  /** The day it was read, for example "2026-12-29". */
  accessedAt: string;
};

export async function loadRecord(
  db: Database | Transaction,
  slug: string,
): Promise<StaffRecord | null> {
  const record = await db.ingredient.findUnique({
    where: { slug },
    include: {
      texts: { where: { locale } },
      facts: { where: { locale }, orderBy: { id: "asc" }, select: factFields },
      aliases: { orderBy: { id: "asc" } },
      sources: { orderBy: { id: "asc" } },
      variantOf: { select: { slug: true, name: true } },
      verifiedBy: { select: { name: true } },
    },
  });
  const text = record?.texts[0];
  if (!record || !text) return null;

  const main = normalizeName(record.name);
  return {
    id: record.id,
    slug: record.slug,
    version: record.updatedAt.toISOString(),
    name: record.name,
    kind: record.kind,
    insNumber: record.insNumber,
    // Checked against the same list before a record is stored.
    functionalClasses: record.functionalClasses as AdditiveClass[],
    isAddedSugar: record.isAddedSugar,
    allergens: record.allergens,
    names: [
      record.name,
      ...record.aliases
        .filter(({ normalized }) => normalized !== main)
        .map(({ alias }) => alias),
    ],
    variantOf: record.variantOf,
    displayName: text.displayName,
    ...toTexts(record),
    facts: record.facts,
    foundByAi: record.foundByAi && record.status === "UNVERIFIED",
    sources: record.sources.map(({ publisher, title, url, section, accessedAt }) => ({
      publisher,
      title,
      url,
      section,
      accessedAt: accessedAt.toISOString().slice(0, 10),
    })),
    status: record.status,
    verifiedAt: record.verifiedAt?.toISOString() ?? null,
    verifiedBy: record.verifiedBy?.name ?? null,
  };
}

/** Every record in the order in which staff go through them. */
export async function listRecords(db: Database) {
  const records = await db.ingredient.findMany({
    select: {
      slug: true,
      name: true,
      status: true,
      kind: true,
      insNumber: true,
      functionalClasses: true,
      allergens: true,
      variantOfId: true,
      texts: { where: { locale }, select: { displayName: true } },
      aliases: { select: { alias: true } },
    },
  });
  return records
    .flatMap(({ texts, aliases, functionalClasses, variantOfId, ...record }) =>
      texts[0]
        ? [
            {
              ...record,
              functionalClasses: functionalClasses as AdditiveClass[],
              isVariant: variantOfId !== null,
              displayName: texts[0].displayName,
              names: aliases.map(({ alias }) => alias),
            },
          ]
        : [],
    )
    .sort((a, b) => a.displayName.localeCompare(b.displayName, locale));
}

export type RecordListItem = Awaited<ReturnType<typeof listRecords>>[number];

/**
 * Every document that a record already uses, the most used one first. Codex has
 * a page for each additive, so an official document gets its own address here.
 */
export async function listDocuments(db: Database) {
  const sources = await db.ingredientSource.findMany({
    select: { publisher: true, title: true, url: true },
  });
  const documents = new Map<string, (typeof sources)[number] & { used: number }>();
  for (const source of sources) {
    const same = documents.get(source.title);
    documents.set(source.title, { ...(same ?? source), used: (same?.used ?? 0) + 1 });
  }
  return [...documents.values()]
    .sort((a, b) => b.used - a.used)
    .map(({ publisher, title, url }) => ({
      publisher,
      title,
      url: officialSources.find((official) => official.title === title)?.url ?? url,
    }));
}

export type CheckAnswer = "checked" | "changed" | "no-source" | "missing";

/**
 * A person says that the record matches its sources. Only the version that
 * this person has read can be checked.
 */
export async function checkRecord(
  db: Database,
  { slug, version, staffId }: { slug: string; version: string; staffId: string },
): Promise<CheckAnswer> {
  // One step in the database, so a change at the same moment is never missed.
  const { count } = await db.ingredient.updateMany({
    where: { slug, updatedAt: new Date(version), sources: { some: {} } },
    data: { status: "VERIFIED", verifiedAt: new Date(), verifiedById: staffId },
  });
  if (count > 0) return "checked";

  const record = await db.ingredient.findUnique({
    where: { slug },
    select: { _count: { select: { sources: true } } },
  });
  if (!record) return "missing";
  return record._count.sources === 0 ? "no-source" : "changed";
}

/** Takes the check back, for example after a tap on the wrong button. */
export async function uncheckRecord(db: Database, slug: string) {
  await db.ingredient.updateMany({ where: { slug }, data: notChecked });
}

export type SaveAnswer =
  | { status: "saved"; slug: string; changed: boolean }
  /** Somebody else changed the record after this person opened it. */
  | { status: "changed" }
  | { status: "missing" }
  | Taken;

/** Stops the whole step and gives the answer to the person. */
class Refused extends Error {
  constructor(readonly answer: SaveAnswer) {
    super("The record was not saved.");
  }
}

/** The same record always gives the same text, whatever the order. */
function fingerprint(record: IngredientRecord) {
  const text = record.texts[locale]!;
  return JSON.stringify([
    record.name,
    record.kind,
    record.insNumber ?? null,
    [...record.functionalClasses].sort(),
    record.variantOf ?? null,
    record.isAddedSugar,
    [...record.allergens].sort(),
    recordAliases(record).map(({ alias }) => alias).sort(),
    [text.displayName, text.explanation, text.purpose, text.caution],
    record.sources
      .map(({ publisher, title, url, section }) => [publisher, title, url, section])
      .sort(),
  ]);
}

/** The stored record in the form that the rules in record.ts describe. */
export function toRecord(record: StaffRecord): IngredientRecord {
  const { displayName, explanation, purpose, caution, sources } = record;
  return {
    slug: record.slug,
    name: record.name,
    kind: record.kind,
    insNumber: record.insNumber ?? undefined,
    functionalClasses: record.functionalClasses,
    variantOf: record.variantOf?.slug,
    isAddedSugar: record.isAddedSugar,
    allergens: record.allergens,
    aliases: record.names.slice(1),
    texts: { [locale]: { displayName, explanation, purpose, caution } },
    sources,
  };
}

/** A changed text keeps the words of its source, so that a person can compare them. */
async function saveText(
  tx: Transaction,
  ingredientId: string,
  kind: FactKind,
  text: string | null,
) {
  const where = { ingredientId, locale, kind };
  if (!text) return void (await tx.ingredientFact.deleteMany({ where }));
  const { count } = await tx.ingredientFact.updateMany({ where, data: { text } });
  if (count === 0) await tx.ingredientFact.create({ data: { ...where, text } });
}

/**
 * Adds a record, or changes the one that "version" belongs to. Everything is
 * saved or nothing. After a change a person has to check the record again.
 */
export async function saveRecord(
  db: Database,
  record: IngredientRecord,
  version: string | null,
): Promise<SaveAnswer> {
  const { name, kind, insNumber, functionalClasses, isAddedSugar, allergens } = record;
  const { texts, sources, variantOf } = record;
  const { displayName, ...written } = texts[locale]!;
  const facts = toFacts(written);
  const aliases = recordAliases(record);
  const sourceRows = sources.map((source) => ({
    ...source,
    accessedAt: new Date(source.accessedAt),
  }));

  try {
    return await db.$transaction(async (tx) => {
      let id: string | null = null;
      if (version) {
        // Holds the record until the end, so two people cannot mix their texts.
        const { count } = await tx.ingredient.updateMany({
          where: { slug: record.slug, updatedAt: new Date(version) },
          data: { updatedAt: new Date(version) },
        });
        const current = await loadRecord(tx, record.slug);
        if (!current) throw new Refused({ status: "missing" });
        if (count === 0) throw new Refused({ status: "changed" });
        if (fingerprint(toRecord(current)) === fingerprint(record)) {
          return { status: "saved", slug: record.slug, changed: false };
        }
        id = current.id;
      }
      const taken = (await findTaken(tx))(record, id);
      if (taken) throw new Refused(taken);

      const general = variantOf
        ? await tx.ingredient.findUnique({ where: { slug: variantOf } })
        : null;
      const data = {
        name,
        kind,
        insNumber: insNumber ?? null,
        functionalClasses,
        isAddedSugar,
        allergens,
        ...notChecked,
        // A record cannot be a kind of itself.
        variantOfId: general && general.id !== id ? general.id : null,
      };

      if (!id) {
        const slug = await freeSlug(tx, record.slug);
        await tx.ingredient.create({
          data: {
            ...data,
            slug,
            aliases: { create: aliases },
            sources: { create: sourceRows },
            texts: { create: { locale, displayName } },
            facts: {
              create: facts.flatMap(({ kind, text }) => (text ? [{ locale, kind, text }] : [])),
            },
          },
        });
        await refreshUnknown(tx);
        return { status: "saved", slug, changed: true };
      }

      await tx.ingredient.update({
        where: { id },
        data: {
          ...data,
          aliases: { deleteMany: {}, create: aliases },
          // A source that stays keeps its row, because facts point to it.
          sources: {
            deleteMany: { NOT: sources.map(({ url, section }) => ({ url, section })) },
            upsert: sourceRows.map((source) => ({
              where: {
                ingredientId_url_section: {
                  ingredientId: id,
                  url: source.url,
                  section: source.section,
                },
              },
              create: source,
              update: source,
            })),
          },
          texts: {
            upsert: {
              where: { ingredientId_locale: { ingredientId: id, locale } },
              create: { locale, displayName },
              update: { displayName },
            },
          },
        },
      });
      for (const { kind, text } of facts) await saveText(tx, id, kind, text);
      await refreshUnknown(tx);
      return { status: "saved", slug: record.slug, changed: true };
    });
  } catch (error) {
    if (error instanceof Refused) return error.answer;
    if (!isUniqueError(error)) throw error;
    // Somebody saved the same name at the same moment.
    const own = version ? await loadRecord(db, record.slug) : null;
    return (await findTaken(db))(record, own?.id ?? null) ?? { status: "changed" };
  }
}

/** Shoppers get "Not enough information" for this ingredient again. */
export async function removeRecord(db: Database, slug: string) {
  await db.$transaction(async (tx) => {
    await tx.ingredient.deleteMany({ where: { slug } });
    await refreshUnknown(tx);
  });
}

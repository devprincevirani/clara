import "server-only";
import { listRoute } from "@/features/ai/repository";
import { loadIngredientDetails } from "@/features/ingredients/repository";
import type { IngredientDetails } from "@/features/ingredients/result";
import type { Database } from "@/lib/prisma-client";

/** How many of the words that Clara did not know the start page shows. */
const mostSeen = 3;

export type Overview = {
  /** All records, and how many of them a person has checked. */
  total: number;
  checked: number;
  records: IngredientDetails[];
  /** The first record that nobody has checked. Null: all are checked. */
  next: IngredientDetails | null;
  /** Words from labels that nobody has dealt with yet. */
  unknown: { count: number; words: { id: string; word: string; times: number }[] };
};

/** Every record as shoppers read it, in the order in which staff check them. */
export async function loadAllRecords(db: Database, locale: string) {
  const all = await db.ingredient.findMany({ select: { id: true } });
  const details = await loadIngredientDetails(
    db,
    all.map(({ id }) => id),
    locale,
  );
  return Object.values(details).sort((a, b) =>
    a.displayName.localeCompare(b.displayName, locale),
  );
}

/** The numbers and records of the start page, for every staff member. */
export async function loadOverview(db: Database, locale: string): Promise<Overview> {
  const [records, unknownCount, words] = await Promise.all([
    loadAllRecords(db, locale),
    db.unknownIngredient.count({ where: { status: "NEW" } }),
    db.unknownIngredient.findMany({
      where: { status: "NEW" },
      orderBy: [{ timesSeen: "desc" }, { lastSeenAt: "desc" }, { id: "asc" }],
      take: mostSeen,
      select: { id: true, sample: true, timesSeen: true },
    }),
  ]);
  const waiting = records.filter(({ status }) => status !== "VERIFIED");

  return {
    total: records.length,
    checked: records.length - waiting.length,
    records,
    next: waiting[0] ?? null,
    unknown: {
      count: unknownCount,
      words: words.map(({ id, sample, timesSeen }) => ({
        id,
        word: sample,
        times: timesSeen,
      })),
    },
  };
}

export type PhotoReader = { model: string; platform: string; testFailed: boolean };

/**
 * The models that read photos, the main one first. Only for people who may
 * manage AI: ask for the right before you call this.
 */
export async function loadPhotoReaders(db: Database): Promise<PhotoReader[]> {
  const route = await listRoute(db, "READ_LABEL");
  return route.map(({ model }) => ({
    model: model.modelId,
    platform: model.platform.name,
    testFailed: model.testPassed === false,
  }));
}

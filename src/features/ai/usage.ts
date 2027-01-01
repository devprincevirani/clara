import { site } from "@/config/site";
import type { Database } from "@/lib/prisma-client";
import { dayOf, lastDays } from "@/lib/day";
import type { Price } from "@/config/model-prices";
import { knownPrice, priceOf } from "./price";
import type { Try } from "./read-photo";

export type NewReading = Try & {
  platform: string;
  modelId: string;
  cost: number | null;
};

export async function saveReadings(db: Database, readings: NewReading[]) {
  if (readings.length > 0) await db.photoReading.createMany({ data: readings });
}

/** How many days the usage page shows. */
export const usageDays = 30;

type Row = {
  day: string;
  platform: string;
  modelId: string;
  photos: number;
  calls: number;
  answers: number;
  failed: number;
  unpriced: number;
  ms: number;
  cost: number;
};

/** One row for each day and model. The database adds the numbers up. */
function loadRows(db: Database, firstDay: string) {
  return db.$queryRaw<Row[]>`
    SELECT * FROM (
      SELECT
        to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${site.timeZone}, 'YYYY-MM-DD') AS "day",
        "platform",
        "modelId",
        (count(*) FILTER (WHERE "attempt" = 1))::int AS "photos",
        count(*)::int AS "calls",
        (count(*) FILTER (WHERE "result" IN ('READ', 'UNREADABLE', 'NO_LIST')))::int AS "answers",
        (count(*) FILTER (WHERE "result" = 'FAILED'))::int AS "failed",
        (count(*) FILTER (WHERE "cost" IS NULL AND "inputTokens" IS NOT NULL))::int AS "unpriced",
        coalesce(sum("ms") FILTER (WHERE "result" IN ('READ', 'UNREADABLE', 'NO_LIST')), 0)::float AS "ms",
        coalesce(sum("cost"), 0)::float AS "cost"
      FROM "PhotoReading"
      WHERE "createdAt" >= ${new Date(Date.parse(firstDay) - 86_400_000)}
      GROUP BY 1, 2, 3
    ) AS "days"
    WHERE "day" >= ${firstDay}`;
}

export type ModelUsage = {
  /** Null when the model was removed. Then its price cannot be changed. */
  id: string | null;
  platform: string;
  modelId: string;
  inUse: boolean;
  /** How often it was asked, and how often it gave no usable answer. */
  calls: number;
  failed: number;
  /** Mean time until an answer came. Null when none came. */
  ms: number | null;
  /** US dollars. */
  cost: number;
  /** Answers that are missing in the cost, because there was no price. */
  unpriced: number;
  price: Price | null;
  /** Set while our own looked-up price counts, and not one from the admin. */
  official: { source: string; readOn: string } | null;
};

export type Usage = {
  /** One entry for each day, also when there was no photo. Today is the last. */
  days: { day: string; photos: number; cost: number }[];
  models: ModelUsage[];
};

const sum = <T>(rows: T[], value: (row: T) => number) =>
  rows.reduce((total, row) => total + value(row), 0);

function summary(rows: Row[]) {
  const answers = sum(rows, (row) => row.answers);
  return {
    calls: sum(rows, (row) => row.calls),
    failed: sum(rows, (row) => row.failed),
    ms: answers > 0 ? Math.round(sum(rows, (row) => row.ms) / answers) : null,
    cost: sum(rows, (row) => row.cost),
    unpriced: sum(rows, (row) => row.unpriced),
  };
}

/** What shoppers' photos came to in the last days. Tests by staff do not count. */
export async function loadUsage(db: Database, now = new Date()): Promise<Usage> {
  const days = lastDays(usageDays, now);
  const [rows, models] = await Promise.all([
    loadRows(db, days[0] ?? dayOf(now)),
    db.aiModel.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        modelId: true,
        inputPrice: true,
        outputPrice: true,
        platform: { select: { name: true, kind: true, baseUrl: true } },
        routes: { select: { id: true } },
      },
    }),
  ]);

  const key = (platform: string, modelId: string) => JSON.stringify([platform, modelId]);
  const byModel = Map.groupBy(rows, (row) => key(row.platform, row.modelId));

  const current = models.map((model): ModelUsage => {
    const name = key(model.platform.name, model.modelId);
    const used = byModel.get(name) ?? [];
    byModel.delete(name);
    const typed = model.inputPrice !== null && model.outputPrice !== null;
    return {
      id: model.id,
      platform: model.platform.name,
      modelId: model.modelId,
      inUse: model.routes.length > 0,
      ...summary(used),
      price: priceOf(model),
      official: typed ? null : knownPrice(model),
    };
  });
  // What is left belongs to models that somebody has removed.
  const removed = [...byModel.values()].flatMap((used): ModelUsage[] =>
    used[0]
      ? [
          {
            id: null,
            platform: used[0].platform,
            modelId: used[0].modelId,
            inUse: false,
            ...summary(used),
            price: null,
            official: null,
          },
        ]
      : [],
  );

  return {
    days: days.map((day) => {
      const ofDay = rows.filter((row) => row.day === day);
      return {
        day,
        photos: sum(ofDay, (row) => row.photos),
        cost: sum(ofDay, (row) => row.cost),
      };
    }),
    models: [...current, ...removed].filter(({ inUse, calls }) => inUse || calls > 0),
  };
}

/** Counts from the next photo on. What was already spent keeps its old price. */
export async function savePrice(db: Database, id: string, { input, output }: Price) {
  await db.aiModel.updateMany({
    where: { id },
    data: { inputPrice: input, outputPrice: output },
  });
}

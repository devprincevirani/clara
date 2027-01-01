import "server-only";
import { loadUsage } from "@/features/ai/usage";
import { loadPhotoDay } from "@/features/scan/photo-limit";
import type { Database } from "@/lib/prisma-client";

/** The photos of today against the limit for the whole site. */
export type Today = { photos: number; limit: number; isFull: boolean };

/** Everything that the usage page shows. */
export async function loadUsagePage(db: Database) {
  const [{ days, models }, day] = await Promise.all([loadUsage(db), loadPhotoDay(db)]);
  const { photosPerVisitor, photosPerDay, isFull } = day;
  const today: Today = { photos: days.at(-1)?.photos ?? 0, limit: photosPerDay, isFull };

  const photos = days.reduce((sum, one) => sum + one.photos, 0);
  const cost = models.reduce((sum, model) => sum + model.cost, 0);
  const unpriced = models.reduce((sum, model) => sum + model.unpriced, 0);
  // With a part of the cost missing, it would look cheaper than it is.
  const costPerPhoto = photos > 0 && cost > 0 && unpriced === 0 ? cost / photos : null;

  return {
    days,
    models,
    today,
    limits: { photosPerVisitor, photosPerDay },
    total: { photos, cost, unpriced, costPerPhoto },
  };
}

/** For the start page. Ask for the right "usage.manage" before you call this. */
export async function loadToday(db: Database): Promise<Today> {
  return (await loadUsagePage(db)).today;
}

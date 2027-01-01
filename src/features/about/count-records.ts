import type { Database } from "@/lib/prisma-client";

/** How many records there are, and how many a person has checked. */
export async function countRecords(db: Database) {
  const [total, checked] = await Promise.all([
    db.ingredient.count(),
    db.ingredient.count({ where: { status: "VERIFIED" } }),
  ]);
  return { total, checked };
}

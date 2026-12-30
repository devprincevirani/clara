import type { Database } from "./prisma-client";

type Limit = { max: number; minutes: number };

/**
 * Counts one more try. Returns false when there were too many in the last
 * minutes. It counts before the answer is checked, so sending many tries at
 * the same moment does not help.
 */
export async function countAttempt(db: Database, key: string, limit: Limit) {
  const now = new Date();
  const windowStart = new Date(now.getTime() - limit.minutes * 60_000);

  const restarted = await db.attemptCount.updateMany({
    where: { key, startedAt: { lt: windowStart } },
    data: { count: 1, startedAt: now },
  });
  if (restarted.count > 0) return true;

  const { count } = await db.attemptCount.upsert({
    where: { key },
    create: { key, count: 1, startedAt: now },
    update: { count: { increment: 1 } },
  });
  return count <= limit.max;
}

export async function clearAttempts(db: Database, key: string) {
  await db.attemptCount.deleteMany({ where: { key } });
}

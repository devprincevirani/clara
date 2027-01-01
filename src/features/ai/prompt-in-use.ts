import type { Database, Transaction } from "@/lib/prisma-client";

/** Prompts that shoppers got, the newest first. */
export const started = {
  where: { task: "READ_LABEL", startedAt: { not: null } },
  orderBy: [{ startedAt: "desc" }, { id: "desc" }],
} as const;

/** The prompt that shoppers get. Every database has one from the start. */
export function loadPrompt(db: Database | Transaction) {
  return db.aiPrompt.findFirstOrThrow({
    where: started.where,
    orderBy: [...started.orderBy],
    select: { id: true, text: true },
  });
}

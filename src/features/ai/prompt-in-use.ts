import type { AiTask } from "@/generated/prisma/enums";
import type { Database, Transaction } from "@/lib/prisma-client";

/** Prompts for one job that were in use, the newest first. */
export const startedFor = (task: AiTask) =>
  ({
    where: { task, startedAt: { not: null } },
    orderBy: [{ startedAt: "desc" }, { id: "desc" }],
  }) as const;

/** The prompt in use for a job. Every database has one from the start. */
export function loadPrompt(db: Database | Transaction, task: AiTask = "READ_LABEL") {
  const { where, orderBy } = startedFor(task);
  return db.aiPrompt.findFirstOrThrow({
    where,
    orderBy: [...orderBy],
    select: { id: true, text: true },
  });
}

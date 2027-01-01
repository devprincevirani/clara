import type { Database } from "@/lib/prisma-client";

/** Takes out all prompts but the first ones, which every database has from the start. */
export async function resetPrompts(db: Database) {
  await db.aiPromptTest.deleteMany();
  await db.aiPrompt.deleteMany({
    where: { OR: [{ startedAt: null }, { startedAt: { gt: new Date(0) } }] },
  });
  return db.aiPrompt.findFirstOrThrow({
    where: { task: "READ_LABEL" },
    select: { id: true, text: true },
  });
}

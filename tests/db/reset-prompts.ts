import type { Database } from "@/lib/prisma-client";

/** Takes out all prompts but the first one, which every database has from the start. */
export async function resetPrompts(db: Database) {
  await db.aiPromptTest.deleteMany();
  await db.aiPrompt.deleteMany({
    where: { OR: [{ startedAt: null }, { startedAt: { gt: new Date(0) } }] },
  });
  return db.aiPrompt.findFirstOrThrow({ select: { id: true, text: true } });
}

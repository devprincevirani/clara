import type { Transaction } from "@/lib/prisma-client";

/**
 * Changes of the prompt, the keys and the models in use wait for each other, and
 * each one sees what the one before has saved. Otherwise a model could start at
 * the moment when a prompt starts that it was never tested with.
 */
export async function lockAiSettings(tx: Transaction) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('ai settings'))`;
}

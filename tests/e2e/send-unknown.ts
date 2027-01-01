import { expect, type Page } from "@playwright/test";
import { connectToTestDatabase } from "../db/test-database";
import { explain } from "./helpers";

const db = connectToTestDatabase();

async function timesSeen(word: string) {
  const saved = await db.unknownIngredient.findFirst({ where: { sample: word } });
  return saved?.timesSeen ?? 0;
}

/**
 * A shopper sends a word that Clara does not know. Clara answers first and
 * saves the word after that, so a test that looks for it at once can be too early.
 */
export async function sendUnknown(page: Page, word: string) {
  const before = await timesSeen(word);
  await explain(page, `Salt, ${word}`);
  await expect.poll(() => timesSeen(word)).toBeGreaterThan(before);
}

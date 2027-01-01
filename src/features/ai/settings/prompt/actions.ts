"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { testPrompt, type TestAnswer } from "@/features/ai/change-prompt";
import * as prompts from "@/features/ai/prompt-repository";
import { promptText } from "@/features/ai/prompt-text";
import { runTest } from "@/features/ai/server";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";
import { keyVault } from "@/lib/key-vault";

const promptId = z.uuid();

/** Lets every model in use read our labels with this text. Shoppers get nothing new. */
export async function testText(text: string): Promise<TestAnswer> {
  const staff = await requireStaff("ai.manage");
  const answer = await testPrompt(db, keyVault, promptText.parse(text), staff.id, runTest);
  // The screen does not know yet that no model is in use.
  if (answer.status === "changed") refresh();
  return answer;
}

/**
 * Gives a tested prompt to shoppers. Takes an id and not a text, so nobody can
 * send a text that was never tested. "seen" is the prompt in use on the screen.
 */
export async function startPrompt(id: string, seen: string): Promise<prompts.StartAnswer> {
  const staff = await requireStaff("ai.manage");
  const answer = await prompts.startPrompt(db, {
    id: promptId.parse(id),
    seen: promptId.parse(seen),
    staffId: staff.id,
  });
  if (answer !== "testFirst") refresh();
  return answer;
}

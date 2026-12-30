import { createHash, timingSafeEqual } from "node:crypto";
import { limits } from "@/config/limits";
import { clearAttempts, countAttempt } from "@/lib/attempts";
import type { Database } from "@/lib/prisma-client";
import { addStaff } from "./save-staff";
import type { StaffInput } from "./staff-input";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Takes the same time for every wrong code, so the time gives no hint. */
function isSameCode(typed: string, expected: string) {
  return timingSafeEqual(digest(typed.trim()), digest(expected));
}

export type SignUpResult = "saved" | "wait" | "code" | "emailTaken";

/**
 * Makes a staff account for somebody who knows the sign-up code. Wrong codes
 * are counted for the whole site, so changing the internet address of a
 * request does not give more tries.
 */
export async function signUp(
  db: Database,
  expectedCode: string,
  typedCode: string,
  person: StaffInput,
): Promise<SignUpResult> {
  const key = "sign-up";
  if (!(await countAttempt(db, key, limits.signUp))) return "wait";
  if (!isSameCode(typedCode, expectedCode)) return "code";

  await clearAttempts(db, key);
  // Only somebody with the code learns whether an email is in use.
  return (await addStaff(db, person)) ? "saved" : "emailTaken";
}

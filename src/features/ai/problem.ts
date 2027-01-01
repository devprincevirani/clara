import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  RetryError,
} from "ai";

/** Why a call to a platform failed. The words are in messages, "staff.problems". */
export const aiProblems = [
  "key",
  "model",
  "limit",
  "rejected",
  "platformDown",
  "unreachable",
  "timeout",
  "format",
  "misread",
  "added",
  "tricked",
  /** Somebody changed the AI settings while a test was running. */
  "changed",
] as const;

export type AiProblem = (typeof aiProblems)[number];

/** "detail" is what the platform said, for the admin. */
export type AiFailure = { problem: AiProblem; detail: string | null };

const longestDetail = 300;

export function problemOfStatus(status: number, message = ""): AiProblem {
  if (status === 401 || status === 403) return "key";
  // Google answers 400 for a wrong key.
  if (status === 400 && /api.?key/i.test(message)) return "key";
  if (status === 404) return "model";
  if (status === 402 || status === 429) return "limit";
  if (status >= 500) return "platformDown";
  return "rejected";
}

/** Some platforms repeat the key in their answer. It must not be stored. */
export function withoutKey(text: string, key: string) {
  return text.replaceAll(key, "[key]").trim().slice(0, longestDetail) || null;
}

/** Turns any error from the AI library into a problem that we can explain. */
export function explainFailure(error: unknown, key: string): AiFailure {
  if (RetryError.isInstance(error)) return explainFailure(error.lastError, key);

  const message = error instanceof Error ? error.message : String(error);
  const detail = withoutKey(message, key);

  if (error instanceof Error && /^(Timeout|Abort)Error$/.test(error.name)) {
    return { problem: "timeout", detail: null };
  }
  if (APICallError.isInstance(error) && error.statusCode) {
    return { problem: problemOfStatus(error.statusCode, message), detail };
  }
  if (
    NoObjectGeneratedError.isInstance(error) ||
    NoOutputGeneratedError.isInstance(error)
  ) {
    return { problem: "format", detail };
  }
  return { problem: "unreachable", detail };
}

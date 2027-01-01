import { NoObjectGeneratedError, type LanguageModel } from "ai";
import { limits } from "@/config/limits";
import { parseLabel } from "@/features/ingredients/parse-list";
import type { ReadingResult } from "@/generated/prisma/enums";
import { readLabel, type LabelReading, type Photo } from "./read-label";

type Answer =
  | { status: "read"; text: string; unclear: string[]; cutOff: boolean }
  | { status: "unreadable" | "noList" };

/** What the shopper's screen gets back for a photo. */
export type PhotoAnswer = Answer | { status: "unavailable" };

/** Never trusts the AI's answer: too long is cut, and an empty list is no list. */
export function toAnswer({ result, text, unclear, cutOff }: LabelReading): Answer {
  if (result !== "read") return { status: result };

  const list = text.trim().slice(0, limits.labelText);
  if (parseLabel(list).items.length === 0) return { status: "noList" };
  return {
    status: "read",
    text: list,
    unclear: unclear
      .map((word) => word.trim())
      .filter((word) => word && word.length <= 80)
      .slice(0, 40),
    cutOff,
  };
}

/** What one call of a model came to. Has nothing that was on the label. */
export type Try = {
  /** 1 is the first model that was asked, 2 the next one. */
  attempt: number;
  result: ReadingResult;
  ms: number;
  inputTokens: number | null;
  outputTokens: number | null;
};

export type Reader = {
  load: () => Promise<LanguageModel | null>;
  /** Hears about every call, also when it failed. */
  onTry: (outcome: Try, error?: unknown) => void;
};

const results = { read: "READ", unreadable: "UNREADABLE", noList: "NO_LIST" } as const;

/** An answer in the wrong form also costs money. Other errors have no tokens. */
function tokensOf(error: unknown) {
  const usage = NoObjectGeneratedError.isInstance(error) ? error.usage : undefined;
  return {
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
  };
}

/**
 * Asks the main model first, and the next one whenever a model fails. The
 * models that are left share the time that is left, so a slow model cannot use
 * up the time of its backup.
 */
export async function readPhoto(
  readers: Reader[],
  photo: Photo,
  prompt: string,
  stop: AbortSignal,
  seconds: number = limits.photo.seconds,
): Promise<PhotoAnswer> {
  const end = Date.now() + seconds * 1000;
  let attempt = 0;
  for (const [index, { load, onTry }] of readers.entries()) {
    if (stop.aborted) break;
    const start = performance.now();
    const done = () => ({
      attempt: ++attempt,
      ms: Math.round(performance.now() - start),
    });
    try {
      const model = await load();
      if (!model) continue;
      const share = Math.max(0, end - Date.now()) / (readers.length - index);
      const timeUp = AbortSignal.timeout(Math.round(share));
      const { reading, ...tokens } = await readLabel(
        model,
        photo,
        prompt,
        AbortSignal.any([stop, timeUp]),
      );
      const answer = toAnswer(reading);
      onTry({ ...done(), result: results[answer.status], ...tokens });
      return answer;
    } catch (error) {
      const result = stop.aborted ? "CANCELLED" : "FAILED";
      onTry({ ...done(), result, ...tokensOf(error) }, error);
    }
  }
  return { status: "unavailable" };
}

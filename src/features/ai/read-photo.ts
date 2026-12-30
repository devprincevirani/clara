import type { LanguageModel } from "ai";
import { limits } from "@/config/limits";
import { parseLabel } from "@/features/ingredients/parse-list";
import { readLabel, type LabelReading, type Photo } from "./read-label";

/** What the shopper's screen gets back for a photo. */
export type PhotoAnswer =
  | { status: "read"; text: string; unclear: string[]; cutOff: boolean }
  | { status: "unreadable" | "noList" | "unavailable" };

/** Never trusts the AI's answer: too long is cut, and an empty list is no list. */
function toAnswer({ result, text, unclear, cutOff }: LabelReading): PhotoAnswer {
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

export type Reader = {
  load: () => Promise<LanguageModel | null>;
  onFailure: (error: unknown) => void;
};

/**
 * Asks the main model first, and the next one whenever a model fails. The
 * models that are left share the time that is left, so a slow model cannot use
 * up the time of its backup.
 */
export async function readPhoto(
  readers: Reader[],
  photo: Photo,
  stop: AbortSignal,
  seconds: number = limits.photo.seconds,
): Promise<PhotoAnswer> {
  const end = Date.now() + seconds * 1000;
  for (const [index, { load, onFailure }] of readers.entries()) {
    if (stop.aborted) break;
    try {
      const model = await load();
      if (!model) continue;
      const share = Math.max(0, end - Date.now()) / (readers.length - index);
      const timeUp = AbortSignal.timeout(Math.round(share));
      const { reading } = await readLabel(
        model,
        photo,
        AbortSignal.any([stop, timeUp]),
      );
      return toAnswer(reading);
    } catch (error) {
      if (!stop.aborted) onFailure(error);
    }
  }
  return { status: "unavailable" };
}

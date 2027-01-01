import "server-only";
import { db } from "@/lib/db";
import { createModel } from "./connection";
import { explainFailure, type AiProblem } from "./problem";
import { loadPrompt } from "./prompt-in-use";
import { readLabel, type Photo } from "./read-label";
import { toAnswer } from "./read-photo";
import { listRoute } from "./repository";
import { connect } from "./server";

/** What the AI made of a photo. The text is empty when it found no list. */
export type PhotoReading = { status: "read" | "unreadable" | "noList"; text: string };

export type PhotoTry =
  | { status: "read"; now: PhotoReading; changed: PhotoReading }
  | { status: "failed"; problem: AiProblem };

/**
 * Lets the main model read a photo of an admin twice: with the prompt in use,
 * and with the text that the admin is writing. Nothing is saved, also not in the
 * numbers on the usage page, because those are about shoppers.
 */
export async function tryPrompt(
  photo: Photo,
  text: string,
  stop: AbortSignal,
): Promise<PhotoTry> {
  const [[main], inUse] = await Promise.all([listRoute(db, "READ_LABEL"), loadPrompt(db)]);
  const connection = main && (await connect(main.model.platform.id));
  if (!connection) return { status: "failed", problem: "changed" };

  const model = createModel(connection, main.model.modelId);
  const read = async (prompt: string): Promise<PhotoReading> => {
    const answer = toAnswer((await readLabel(model, photo, prompt, stop)).reading);
    return { status: answer.status, text: answer.status === "read" ? answer.text : "" };
  };
  try {
    const now = read(inUse.text);
    const changed = text === inUse.text ? now : read(text);
    const answers = await Promise.all([now, changed]);
    return { status: "read", now: answers[0], changed: answers[1] };
  } catch (error) {
    return { status: "failed", problem: explainFailure(error, connection.key).problem };
  }
}

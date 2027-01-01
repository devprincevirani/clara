import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { createModel } from "./connection";
import { costOf, priceOf } from "./price";
import { explainFailure } from "./problem";
import { loadPrompt } from "./prompt-in-use";
import type { Photo } from "./read-label";
import { readPhoto, type PhotoAnswer } from "./read-photo";
import { listRoute } from "./repository";
import { connect } from "./server";
import { saveReadings, type NewReading } from "./usage";

/** Reads a photo with the models that an admin has switched on. */
export async function readPhotoWithModelsInUse(
  photo: Photo,
  stop: AbortSignal,
): Promise<PhotoAnswer> {
  const [route, prompt] = await Promise.all([listRoute(db, "READ_LABEL"), loadPrompt(db)]);
  const readings: NewReading[] = [];

  // The shopper does not wait for this, and a failure does not affect them.
  after(async () => {
    try {
      await saveReadings(db, readings);
    } catch {
      console.error("Could not save the use of the AI models.");
    }
  });

  return readPhoto(
    route.map(({ model }) => ({
      async load() {
        const connection = await connect(model.platform.id);
        return connection && createModel(connection, model.modelId);
      },
      onTry(outcome, error) {
        readings.push({
          ...outcome,
          platform: model.platform.name,
          modelId: model.modelId,
          cost: costOf(outcome, priceOf(model)),
        });
        if (outcome.result !== "FAILED") return;
        // Only the kind of problem. The photo and its text never go in a log.
        const { problem } = explainFailure(error, "");
        console.error(`Model ${model.modelId} could not read a photo: ${problem}`);
      },
    })),
    photo,
    prompt.text,
    stop,
  );
}

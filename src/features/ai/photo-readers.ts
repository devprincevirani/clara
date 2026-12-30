import "server-only";
import { aiPlatforms } from "@/config/ai-platforms";
import { db } from "@/lib/db";
import { createModel } from "./connection";
import { explainFailure } from "./problem";
import type { Photo } from "./read-label";
import { readPhoto, type PhotoAnswer } from "./read-photo";
import { listRoute } from "./repository";
import { connect } from "./server";

/**
 * The companies that may get a photo, for the privacy line. Empty when no
 * model is in use. The admin's own name for a platform stays private.
 */
export async function photoReaderNames(): Promise<string[]> {
  const route = await listRoute(db, "READ_LABEL");
  const names = route.map(({ model: { platform } }) =>
    platform.baseUrl
      ? new URL(platform.baseUrl).hostname
      : aiPlatforms[platform.kind].name,
  );
  return [...new Set(names)];
}

/** Reads a photo with the models that an admin has switched on. */
export async function readPhotoWithModelsInUse(
  photo: Photo,
  stop: AbortSignal,
): Promise<PhotoAnswer> {
  const route = await listRoute(db, "READ_LABEL");
  return readPhoto(
    route.map(({ model }) => ({
      async load() {
        const connection = await connect(model.platform.id);
        return connection && createModel(connection, model.modelId);
      },
      onFailure(error) {
        // Only the kind of problem. The photo and its text never go in a log.
        const { problem } = explainFailure(error, "");
        console.error(`Model ${model.modelId} could not read a photo: ${problem}`);
      },
    })),
    photo,
    stop,
  );
}

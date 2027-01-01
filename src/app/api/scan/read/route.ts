import { after } from "next/server";
import { limits } from "@/config/limits";
import { photoCompanies } from "@/features/ai/photo-companies";
import { readPhotoWithModelsInUse } from "@/features/ai/photo-readers";
import { countPhoto, forgetOldCounts } from "@/features/scan/photo-limit";
import { readVisitor } from "@/features/scan/visitor";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { readBytes } from "@/lib/read-bytes";

const mediaType = "image/jpeg";
const isJpeg = (data: Uint8Array) =>
  data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

/**
 * Reads the ingredient list in a photo. The photo is only in memory while the
 * AI reads it. It is never saved.
 */
export async function POST(request: Request) {
  if (request.headers.get("content-type") !== mediaType) {
    return Response.json({ error: "not-a-photo" }, { status: 415 });
  }
  const data = await readBytes(request, limits.photo.bytes);
  if (!data) return Response.json({ error: "too-large" }, { status: 413 });
  if (!isJpeg(data)) {
    return Response.json({ error: "not-a-photo" }, { status: 415 });
  }

  const headers = { "Cache-Control": "no-store" };
  // Without a model nothing is sent and nothing costs money, so nothing counts.
  if ((await photoCompanies()).length === 0) {
    return Response.json({ status: "unavailable" }, { headers });
  }
  after(() => forgetOldCounts(db));
  const refused = await countPhoto(db, env.AUTH_SECRET, await readVisitor(request));
  const answer =
    refused ?? (await readPhotoWithModelsInUse({ data, mediaType }, request.signal));
  return Response.json(answer, { headers });
}

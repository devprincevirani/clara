import { limits } from "@/config/limits";
import { readPhotoWithModelsInUse } from "@/features/ai/photo-readers";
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

  const answer = await readPhotoWithModelsInUse({ data, mediaType }, request.signal);
  return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
}

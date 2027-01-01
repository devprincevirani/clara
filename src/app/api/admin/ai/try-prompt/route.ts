import { limits } from "@/config/limits";
import { promptText } from "@/features/ai/prompt-text";
import { tryPrompt } from "@/features/ai/try-prompt";
import { getStaff } from "@/features/staff/session";
import { isJpeg } from "@/lib/is-jpeg";
import { can } from "@/lib/permissions";
import { readBytes } from "@/lib/read-bytes";

/** The prompt, in letters of up to 4 bytes, and what a form adds. */
const room = limits.prompt * 4 + 4000;

/**
 * Reads a photo of an admin with the prompt in use and with a new one. The photo
 * is only in memory while the AI reads it. It is never saved.
 */
export async function POST(request: Request) {
  const staff = await getStaff();
  if (!staff || !can(staff.role, "ai.manage")) {
    return Response.json({ error: "not-allowed" }, { status: 403 });
  }
  const bytes = await readBytes(request, limits.photo.bytes + room);
  if (!bytes) return Response.json({ error: "too-large" }, { status: 413 });

  const type = request.headers.get("content-type") ?? "";
  const form = await new Response(new Uint8Array(bytes), { headers: { "Content-Type": type } })
    .formData()
    .catch(() => null);
  const text = promptText.safeParse(form?.get("prompt"));
  const file = form?.get("photo");
  if (!text.success || !(file instanceof Blob)) {
    return Response.json({ error: "not-a-form" }, { status: 400 });
  }
  const data = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(data)) return Response.json({ error: "not-a-photo" }, { status: 415 });

  const answer = await tryPrompt({ data, mediaType: "image/jpeg" }, text.data, request.signal);
  return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
}

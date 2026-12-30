import type { PhotoAnswer } from "@/features/ai/read-photo";

export type SendResult = PhotoAnswer | { status: "offline" };

/** Sends a photo to our server and waits until the AI has read it. */
export async function sendPhoto(photo: Blob, signal: AbortSignal): Promise<SendResult> {
  let response: Response;
  try {
    response = await fetch("/api/scan/read", {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body: photo,
      signal,
    });
  } catch {
    return { status: "offline" };
  }
  try {
    if (response.ok) return (await response.json()) as PhotoAnswer;
  } catch {
    // An answer that we do not understand counts as no answer.
  }
  return { status: "unavailable" };
}

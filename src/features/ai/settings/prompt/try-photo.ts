import type { PhotoTry } from "@/features/ai/try-prompt";

/** Lets the AI read a photo with the prompt in use and with this text. */
export async function tryPhoto(photo: Blob, text: string): Promise<PhotoTry> {
  const body = new FormData();
  body.set("photo", photo);
  body.set("prompt", text);
  const response = await fetch("/api/admin/ai/try-prompt", { method: "POST", body });
  if (!response.ok) throw new Error(`The photo was not read: ${response.status}`);
  return (await response.json()) as PhotoTry;
}

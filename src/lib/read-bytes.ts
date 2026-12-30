/** Reads what a browser sends, but stops as soon as it is too large. */
export async function readBytes(
  request: Request,
  max: number,
): Promise<Uint8Array | null> {
  if (Number(request.headers.get("content-length")) > max) return null;

  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > max) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

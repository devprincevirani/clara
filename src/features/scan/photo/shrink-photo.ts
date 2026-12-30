import { limits } from "@/config/limits";

/**
 * Makes a photo small enough to send quickly. Drawing it again also removes
 * the hidden details of the file, such as the place where it was taken.
 * Fails when the browser cannot open the file.
 */
export async function shrinkPhoto(file: Blob) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, limits.photo.side / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot draw the photo.");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const photo = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!photo) throw new Error("This browser cannot save the photo.");
  return { photo, width: canvas.width, height: canvas.height };
}

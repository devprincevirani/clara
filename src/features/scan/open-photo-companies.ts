import "server-only";
import { photoCompanies } from "@/features/ai/photo-companies";
import { db } from "@/lib/db";
import { loadPhotoDay } from "./photo-limit";

/**
 * The companies that may get the next photo. Empty when no model is in use, or
 * when all photos of today are sent. Then a shopper can only type.
 */
export async function openPhotoCompanies() {
  const [companies, { isFull }] = await Promise.all([photoCompanies(), loadPhotoDay(db)]);
  return isFull ? [] : companies;
}

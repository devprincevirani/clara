import { z } from "zod";
import { limits } from "@/config/limits";

/** The largest numbers that an admin can type. */
export const most = {
  photosPerVisitor: 500,
  photosPerDay: limits.photosPerDay.most,
  /** US dollars for a million tokens. */
  price: 10_000,
};

/** A whole number, also when it is written as "1,000" or "1 000". */
const whole = z
  .string()
  .transform((text) => text.replace(/[\s,]/g, ""))
  .pipe(z.string().regex(/^\d{1,9}$/))
  .transform(Number);

export const limitsInput = z.object({
  photosPerVisitor: whole.pipe(z.number().min(1).max(most.photosPerVisitor)),
  photosPerDay: whole.pipe(z.number().max(most.photosPerDay)),
});

/** Dollars, also with the sign. A comma is refused: it means different things. */
const price = z
  .string()
  .transform((text) => text.replace(/[\s$]/g, ""))
  .pipe(z.string().regex(/^(\d{1,6}(\.\d{0,6})?|\.\d{1,6})$/))
  .transform(Number)
  .pipe(z.number().max(most.price));

export const priceInput = z.object({ input: price, output: price });

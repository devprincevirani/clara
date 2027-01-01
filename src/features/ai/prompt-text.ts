import { z } from "zod";
import { limits } from "@/config/limits";

/** What an admin typed, with the line ends that our own text has. */
export const promptText = z
  .string()
  .transform((text) => text.replace(/\r\n?/g, "\n").trim())
  .pipe(z.string().min(1).max(limits.prompt));

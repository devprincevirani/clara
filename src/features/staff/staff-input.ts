import { z } from "zod";
import { limits } from "@/config/limits";
import { StaffRole } from "@/generated/prisma/enums";

const { min, max } = limits.password;

/** What we need to know about a person who works on Clara. */
export const staffInput = z.object({
  name: z.string().trim().min(1, "Type a name."),
  email: z.string().trim().toLowerCase().pipe(z.email("Type a valid email.")),
  password: z
    .string()
    .min(min, `Use at least ${min} characters.`)
    .max(max, `Use at most ${max} characters.`),
  role: z.enum(StaffRole),
});

export type StaffInput = z.infer<typeof staffInput>;

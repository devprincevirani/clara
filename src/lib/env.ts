import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

/** Settings from .env. Stops with a clear error when one is missing. */
export const env = envSchema.parse(process.env);

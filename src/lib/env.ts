import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** The address people open, for example "https://clara.example". */
  APP_URL: z.url({ protocol: /^https?$/ }),
  /** Signs the staff login cookie. */
  AUTH_SECRET: z.string().min(32),
  /** Locks the AI keys in the database: 32 random bytes, as base64. */
  ENCRYPTION_KEY: z.base64().length(44),
  /** Lets a new staff member sign up. Without it, sign-up is closed. */
  SIGN_UP_CODE: z.preprocess(
    (value) => value || undefined,
    z
      .string()
      .trim()
      .min(12, "SIGN_UP_CODE in .env needs at least 12 characters.")
      .optional(),
  ),
  /** Only needed when you reach OpenAI through a server of your own. */
  OPENAI_BASE_URL: z.url().optional(),
  /** Only for the browser tests: a server with pretend official pages. */
  SOURCES_BASE_URL: z.url().optional(),
});

/** Vercel knows the address itself, also when you add your own domain later. */
const vercelAddress = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Easily copied from .env by mistake. Online, nobody could sign in with it. */
const isLocal = (address = "") => /^https?:\/\/(localhost|127\.0\.0\.1)\b/.test(address);
const typedAddress =
  vercelAddress && isLocal(process.env.APP_URL) ? undefined : process.env.APP_URL;

/** Settings from .env or the hosting. Stops with a clear error when one is missing. */
export const env = envSchema.parse({
  ...process.env,
  APP_URL: typedAddress || (vercelAddress && `https://${vercelAddress}`),
});

import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

/**
 * The only login address that is open to the internet. Better Auth has many
 * more, but Clara does not use them, so they do not exist here.
 */
export const { POST } = toNextJsHandler(auth);

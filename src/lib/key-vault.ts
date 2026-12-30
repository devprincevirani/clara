import "server-only";
import { env } from "./env";
import { createVault } from "./vault";

/** The one vault of the app. Its key comes from .env. */
export const keyVault = createVault(env.ENCRYPTION_KEY);

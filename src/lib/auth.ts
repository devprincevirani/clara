import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { StaffRole } from "@/generated/prisma/enums";
import { db } from "./db";
import { env } from "./env";

const day = 60 * 60 * 24;

/**
 * Staff login. Better Auth's own sign-up stays closed. An account is made with
 * the sign-up code (features/staff/sign-up.ts) or with "npm run staff".
 */
export const auth = betterAuth({
  appName: site.name,
  baseURL: env.APP_URL,
  secret: env.AUTH_SECRET,
  // Vercel gives every version an address of its own. A page may sign in at the
  // address it came from. A page of another site still may not.
  trustedOrigins: (request) => {
    const host = request?.headers.get("host");
    return host ? [`${new URL(env.APP_URL).protocol}//${host}`] : [];
  },
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: limits.password.min,
    maxPasswordLength: limits.password.max,
  },
  user: {
    additionalFields: {
      // input: false means that nobody can choose their own role.
      role: { type: Object.values(StaffRole), required: true, input: false },
    },
  },
  session: { expiresIn: 7 * day, updateAge: day },
  // Attempts are counted for each internet address. It comes from the header
  // "x-forwarded-for", so the hosting must set that header itself. If it uses
  // another one, name it in advanced.ipAddress.ipAddressHeaders.
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: { "/sign-in/email": { window: 60, max: 5 } },
  },
  // Prisma makes the ids, like for all other tables.
  advanced: { database: { generateId: false } },
  plugins: [nextCookies()],
});

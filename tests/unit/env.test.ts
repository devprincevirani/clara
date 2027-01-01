import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const secret = Buffer.alloc(32, 1).toString("base64");

async function loadAddress(settings: Record<string, string | undefined>) {
  const all = {
    DATABASE_URL: "postgresql://localhost/pretend",
    AUTH_SECRET: secret,
    ENCRYPTION_KEY: secret,
    APP_URL: undefined,
    VERCEL_PROJECT_PRODUCTION_URL: undefined,
    ...settings,
  };
  for (const [name, value] of Object.entries(all)) vi.stubEnv(name, value);
  return (await import("@/lib/env")).env.APP_URL;
}

const online = { VERCEL_PROJECT_PRODUCTION_URL: "clara.example" };

it.each([
  [{ APP_URL: "http://localhost:3100" }, "http://localhost:3100"],
  [online, "https://clara.example"],
  // Copied from the computer by mistake.
  [{ ...online, APP_URL: "http://localhost:3100" }, "https://clara.example"],
  [{ ...online, APP_URL: "https://food.example" }, "https://food.example"],
])("finds the address of the app with %o", async (settings, address) => {
  expect(await loadAddress(settings)).toBe(address);
});

it("stops with a clear error when nobody knows the address", async () => {
  await expect(loadAddress({})).rejects.toThrow(/APP_URL/);
});

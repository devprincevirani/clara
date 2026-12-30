import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createVault } from "@/lib/vault";

const newKey = () => randomBytes(32).toString("base64");
const secret = "AIza-pretend-key-1234";

describe("vault", () => {
  const vault = createVault(newKey());

  it("gives back what was locked", () => {
    expect(vault.unlock(vault.lock(secret, "a"), "a")).toBe(secret);
  });

  it("hides the text and never locks it the same way twice", () => {
    const box = vault.lock(secret, "a");
    expect(box).not.toContain("pretend");
    expect(Buffer.from(box.split(".")[3]!, "base64url").toString()).not.toContain("pretend");
    expect(vault.lock(secret, "a")).not.toBe(box);
  });

  it("stays locked for another row", () => {
    expect(() => vault.unlock(vault.lock(secret, "a"), "b")).toThrow();
  });

  it("stays locked with another encryption key", () => {
    expect(() => createVault(newKey()).unlock(vault.lock(secret, "a"), "a")).toThrow();
  });

  it.each([0, 1, 2, 3])("notices a change in part %i", (index) => {
    const parts = vault.lock(secret, "a").split(".");
    const part = parts[index]!;
    parts[index] = (part.startsWith("A") ? "B" : "A") + part.slice(1);
    expect(() => vault.unlock(parts.join("."), "a")).toThrow();
  });

  it("does not accept a short tag", () => {
    const parts = vault.lock(secret, "a").split(".");
    parts[2] = Buffer.from(parts[2]!, "base64url").subarray(0, 4).toString("base64url");
    expect(() => vault.unlock(parts.join("."), "a")).toThrow();
  });

  it("refuses an encryption key of the wrong length", () => {
    expect(() => createVault(randomBytes(16).toString("base64"))).toThrow();
  });
});

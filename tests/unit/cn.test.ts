import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/cn";

const tokens = readFileSync(
  new URL("../../src/styles/tokens.css", import.meta.url),
  "utf8",
);

/** Names of the tokens of one kind, for example "touch" from --spacing-touch. */
function tokenNames(kind: string) {
  const pattern = new RegExp(`--${kind}-([a-z]+(?:-[a-z]+)*):`, "g");
  return [...tokens.matchAll(pattern)].map((match) => match[1]!);
}

describe("cn", () => {
  it("lets the later size win", () => {
    expect(cn("min-h-touch", "min-h-14")).toBe("min-h-14");
  });

  it("keeps a text size and a text colour together", () => {
    expect(cn("text-title", "text-ink")).toBe("text-title text-ink");
  });

  it.each([
    ["spacing", "p", "p-1"],
    ["text", "text", "text-lg"],
    ["radius", "rounded", "rounded-md"],
  ])("knows every %s token", (kind, prefix, standard) => {
    const names = tokenNames(kind).filter((name) => !name.includes("--"));
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(cn(`${prefix}-${name}`, standard)).toBe(standard);
    }
  });
});

import { expect, it } from "vitest";
import { can } from "@/lib/permissions";

it("lets only admins change the AI settings", () => {
  expect(can("ADMIN", "ai.manage")).toBe(true);
  expect(can("REVIEWER", "ai.manage")).toBe(false);
});

import { expect, it } from "vitest";
import { can } from "@/lib/permissions";

it.each(["ai.manage", "usage.manage", "team.manage"] as const)(
  "lets only admins do '%s'",
  (permission) => {
    expect(can("ADMIN", permission)).toBe(true);
    expect(can("REVIEWER", permission)).toBe(false);
  },
);

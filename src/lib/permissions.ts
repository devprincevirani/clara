import type { StaffRole } from "@/generated/prisma/enums";

/** Who may do what. This is the only place that decides it. */
const permissions = {
  "ai.manage": ["ADMIN"],
} satisfies Record<string, StaffRole[]>;

export type Permission = keyof typeof permissions;

export function can(role: StaffRole, permission: Permission) {
  return (permissions[permission] as StaffRole[]).includes(role);
}

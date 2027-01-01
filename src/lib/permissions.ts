import type { StaffRole } from "@/generated/prisma/enums";

/** Who may do what. This is the only place that decides it. */
const permissions = {
  "ai.manage": ["ADMIN"],
  /** See what AI costs, and set the limits for photos. */
  "usage.manage": ["ADMIN"],
  /** Change the role of a staff member, or remove them. */
  "team.manage": ["ADMIN"],
  /** Add, change and check records, and answer unknown words. */
  "records.edit": ["ADMIN", "REVIEWER"],
  /** Cannot be undone. */
  "records.remove": ["ADMIN"],
} satisfies Record<string, StaffRole[]>;

export type Permission = keyof typeof permissions;

export function can(role: StaffRole, permission: Permission) {
  return (permissions[permission] as StaffRole[]).includes(role);
}

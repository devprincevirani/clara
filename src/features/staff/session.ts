import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { site } from "@/config/site";
import { auth } from "@/lib/auth";
import { can, type Permission } from "@/lib/permissions";

/** The signed-in staff member, or null. Asked once for each request. */
export const getStaff = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role } = session.user;
  return { id, name, email, role };
});

/**
 * Every staff page and every staff action starts with this. A hidden button is
 * not enough protection, because a request can be sent without the button.
 */
export async function requireStaff(permission?: Permission) {
  const staff = await getStaff();
  if (!staff) redirect(site.links.staffLogin);
  if (permission && !can(staff.role, permission)) redirect(site.links.staff);
  return staff;
}

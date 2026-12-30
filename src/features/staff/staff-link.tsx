"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { staffLinkStyles } from "./staff-link-styles";

/** A link in the staff header. It is underlined while you are in its area. */
export function StaffLink({ href, children }: { href: string; children: ReactNode }) {
  const path = usePathname();
  const here = path === href ? "page" : path.startsWith(`${href}/`) ? true : undefined;

  return (
    <Link href={href} aria-current={here} className={staffLinkStyles}>
      {children}
    </Link>
  );
}

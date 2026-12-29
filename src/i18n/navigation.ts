import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Use this Link instead of next/link, so links keep the chosen language. */
export const { Link, redirect, usePathname, useRouter } =
  createNavigation(routing);

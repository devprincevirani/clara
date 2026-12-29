import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Picks the language for each page request. */
export default createMiddleware(routing);

export const config = {
  // Everything except the API, the staff area, Next.js files and static files.
  matcher: "/((?!api|admin|_next|.*\\..*).*)",
};

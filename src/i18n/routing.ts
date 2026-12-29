import { defineRouting } from "next-intl/routing";

/**
 * To add a language: add its code here and create messages/<code>.json.
 * English has no prefix in the address. Others do, for example /hi/scan.
 */
export const routing = defineRouting({
  locales: ["en"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});

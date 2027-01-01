import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { site } from "@/config/site";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const messages = await import(`../../messages/${locale}.json`);
  return { locale, messages: messages.default, timeZone: site.timeZone };
});

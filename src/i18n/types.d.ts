import type messages from "../../messages/en.json";
import type { routing } from "./routing";

// Makes TypeScript report a missing or misspelt message key.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}

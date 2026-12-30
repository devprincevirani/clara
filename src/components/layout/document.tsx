import { NextIntlClientProvider, type Messages } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import "@/styles/globals.css";

const anek = Anek_Latin({
  subsets: ["latin"],
  // Headlines use the narrow form of the same font.
  axes: ["wdth"],
  variable: "--font-anek",
});

type DocumentProps = {
  locale: string;
  /** The texts that the browser needs. */
  messages: Partial<Messages>;
  children: ReactNode;
};

/** The frame of every page, for shoppers and for staff. */
export async function Document({ locale, messages, children }: DocumentProps) {
  const t = await getTranslations("common");

  return (
    <html lang={locale} className={anek.variable}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={messages}>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-control focus:bg-action focus:px-4 focus:py-3 focus:text-on-action"
          >
            {t("skipToContent")}
          </a>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

export function Main({ children }: { children: ReactNode }) {
  return (
    <main id="content" tabIndex={-1} className="flex-1 outline-none">
      {children}
    </main>
  );
}

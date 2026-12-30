import { NextIntlClientProvider, type Messages } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

type StaffTextsProps = {
  of: (keyof Messages["staff"])[];
  /** The 3D croissant has words for screen readers. */
  withPictures?: boolean;
  children: ReactNode;
};

/**
 * Sends the browser the texts that one staff screen needs, and no others. So a
 * Reviewer gets nothing about the AI settings, and the login page only itself.
 */
export async function StaffTexts({ of, withPictures, children }: StaffTextsProps) {
  const { common, pictures, staff } = await getMessages();
  const texts = Object.fromEntries(of.map((part) => [part, staff[part]]));

  return (
    <NextIntlClientProvider
      messages={{ common, staff: texts, ...(withPictures ? { pictures } : null) }}
    >
      {children}
    </NextIntlClientProvider>
  );
}

import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

/**
 * The texts of the form for the browser. The card beside it says the same as
 * the page of a shopper, so it uses the words of that page.
 */
export async function RecordTexts({ children }: { children: ReactNode }) {
  const { common, additiveClasses, allergenGroups, details, pictures, result, staff } =
    await getMessages();

  return (
    <NextIntlClientProvider
      messages={{
        common,
        additiveClasses,
        allergenGroups,
        details,
        pictures,
        result: { tags: result.tags, allergens: result.allergens },
        staff: {
          record: staff.record,
          // Only the server writes about removing, and only for an Admin.
          recordForm: { ...staff.recordForm, remove: undefined },
        },
      }}
    >
      {children}
    </NextIntlClientProvider>
  );
}

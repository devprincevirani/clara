import type { Metadata, Viewport } from "next";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Document } from "@/components/layout/document";

export const viewport: Viewport = { themeColor: "#ffffff" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.header");
  return {
    title: { default: t("name"), template: `%s | ${t("name")}` },
    robots: { index: false, follow: false },
  };
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Only the common texts. Each staff screen adds its own, see StaffTexts.
  const { common } = await getMessages();
  return (
    <Document locale={await getLocale()} messages={{ common }}>
      {children}
    </Document>
  );
}
